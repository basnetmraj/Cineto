# ============================================================
# Hybrid Recommendation Engine — Cineto's "AI brain".
#
# Combines three complementary techniques:
#
#   1. SVD (Surprise library)   — collaborative filtering on the
#      user x item rating matrix. Captures "users like you also
#      loved this" patterns. This is the main driver of "For You".
#
#   2. KNN (scikit-learn)       — item-item content similarity
#      using a genre/country/language feature vector. Powers
#      "More Like This" and helps with cold-start items that have
#      few ratings (no collaborative signal yet, but genre works).
#
#   3. LightGBM (ranking layer) — re-ranks the candidate pool that
#      SVD+KNN produce, using engineered features (predicted SVD
#      score, item popularity, user's avg rating, genre-overlap
#      with the user's rating history, recency). This is what
#      actually decides final order in "For You".
#
# Artifacts (trained model files) are saved to ./artifacts and
# loaded lazily. If no artifacts exist yet (fresh install, not
# enough ratings), the engine gracefully falls back to a
# popularity-based recommendation so the UI never breaks.
#
# Train with:  python -m app.ml.train_model
# ============================================================
import os
import joblib
import numpy as np
import pandas as pd
from pathlib import Path

from sqlalchemy import select
from app.database import SessionLocal
from app.models import Movie, Series, MovieRating, SeriesRating

ARTIFACT_DIR = Path(__file__).parent / "artifacts"
SVD_PATH = ARTIFACT_DIR / "svd_model.joblib"
KNN_PATH = ARTIFACT_DIR / "knn_model.joblib"
LGB_PATH = ARTIFACT_DIR / "lgbm_model.joblib"
ITEM_FEATURES_PATH = ARTIFACT_DIR / "item_features.joblib"


class HybridRecommender:
    """Loads trained artifacts (if present) and serves recommendations."""

    def __init__(self):
        self.svd = None
        self.knn = None
        self.lgbm = None
        self.item_features = None  # DataFrame: index=(type,id), columns=one-hot genre/country vector
        self._load_artifacts()

    def _load_artifacts(self):
        if SVD_PATH.exists():
            self.svd = joblib.load(SVD_PATH)
        if KNN_PATH.exists():
            self.knn = joblib.load(KNN_PATH)
        if LGB_PATH.exists():
            self.lgbm = joblib.load(LGB_PATH)
        if ITEM_FEATURES_PATH.exists():
            self.item_features = joblib.load(ITEM_FEATURES_PATH)

    # ------------------------------------------------------------------
    # FOR YOU — personalized ranking
    # ------------------------------------------------------------------
    def recommend_for_user(self, user_id: str, top_n: int = 20):
        """
        Returns a ranked list of (item_type, item_id) tuples.
        Cold-start (no trained model, or user has < 3 ratings) falls
        back to popularity-based trending so the UI always has content.
        """
        if self.svd is None:
            return self._fallback_popular(top_n)

        db = SessionLocal()
        try:
            rated_movie_ids = {
                r.movie_id for r in db.execute(
                    select(MovieRating).where(MovieRating.user_id == user_id)
                ).scalars().all()
            }
            rated_series_ids = {
                r.series_id for r in db.execute(
                    select(SeriesRating).where(SeriesRating.user_id == user_id)
                ).scalars().all()
            }

            if len(rated_movie_ids) + len(rated_series_ids) < 3:
                # Not enough signal for collaborative filtering yet.
                return self._fallback_popular(top_n)

            # Candidate pool = all items the user hasn't rated yet.
            all_movies = db.execute(select(Movie.id)).scalars().all()
            all_series = db.execute(select(Series.id)).scalars().all()
            candidates = (
                [("movie", mid) for mid in all_movies if mid not in rated_movie_ids]
                + [("series", sid) for sid in all_series if sid not in rated_series_ids]
            )

            # Step 1: SVD predicted rating per candidate.
            svd_scores = {
                (t, i): self.svd.predict(str(user_id), f"{t}_{i}").est
                for t, i in candidates
            }

            # Step 2: LightGBM re-ranks using engineered features.
            if self.lgbm is not None:
                feature_rows = []
                for (t, i) in candidates:
                    row = self._build_feature_row(db, user_id, t, i, svd_scores[(t, i)])
                    feature_rows.append(row)
                feat_df = pd.DataFrame(feature_rows)
                scores = self.lgbm.predict(feat_df[self._lgbm_feature_cols()])
                ranked = sorted(zip(candidates, scores), key=lambda x: x[1], reverse=True)
            else:
                ranked = sorted(svd_scores.items(), key=lambda x: x[1], reverse=True)

            return [c for c, _ in ranked[:top_n]]
        finally:
            db.close()

    def _build_feature_row(self, db, user_id, item_type, item_id, svd_score):
        item = db.get(Movie if item_type == "movie" else Series, item_id)
        return {
            "svd_score": svd_score,
            "popularity": float(item.popularity or 0),
            "avg_rating": float(item.avg_rating or 0),
            "rating_count": item.rating_count or 0,
            "is_movie": 1 if item_type == "movie" else 0,
        }

    @staticmethod
    def _lgbm_feature_cols():
        return ["svd_score", "popularity", "avg_rating", "rating_count", "is_movie"]

    def _fallback_popular(self, top_n):
        """Cold-start / no-model fallback: highest popularity items."""
        db = SessionLocal()
        try:
            movies = db.execute(select(Movie).order_by(Movie.popularity.desc()).limit(top_n)).scalars().all()
            series_list = db.execute(select(Series).order_by(Series.popularity.desc()).limit(top_n)).scalars().all()
            merged = [("movie", m.id) for m in movies] + [("series", s.id) for s in series_list]
            return merged[:top_n]
        finally:
            db.close()

    # ------------------------------------------------------------------
    # MORE LIKE THIS — content-based KNN similarity
    # ------------------------------------------------------------------
    def similar_items(self, item_type: str, item_id: int, top_n: int = 12):
        """Returns (type, id) tuples most similar to the given item via KNN on content features."""
        if self.knn is None or self.item_features is None:
            return self._fallback_same_genre(item_type, item_id, top_n)

        key = (item_type, item_id)
        if key not in self.item_features.index:
            return self._fallback_same_genre(item_type, item_id, top_n)

        vector = self.item_features.loc[[key]].values
        distances, indices = self.knn.kneighbors(vector, n_neighbors=top_n + 1)
        neighbor_keys = self.item_features.index[indices[0]]
        return [k for k in neighbor_keys if k != key][:top_n]

    def _fallback_same_genre(self, item_type, item_id, top_n):
        """Cold-start similarity: just match on shared genres."""
        db = SessionLocal()
        try:
            model = Movie if item_type == "movie" else Series
            item = db.get(model, item_id)
            if not item or not item.genres:
                return []
            movies = db.execute(
                select(Movie).where(Movie.genres.overlap(item.genres)).order_by(Movie.avg_rating.desc()).limit(top_n)
            ).scalars().all()
            series_list = db.execute(
                select(Series).where(Series.genres.overlap(item.genres)).order_by(Series.avg_rating.desc()).limit(top_n)
            ).scalars().all()
            merged = [("movie", m.id) for m in movies if m.id != item_id] + \
                     [("series", s.id) for s in series_list if s.id != item_id]
            return merged[:top_n]
        finally:
            db.close()
