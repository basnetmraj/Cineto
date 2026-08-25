# ============================================================
# Offline training script for the Hybrid Recommender.
#
# Run manually (or on a nightly cron / scheduled job) whenever
# there's enough new rating data:
#
#   cd backend
#   python -m app.ml.train_model
#
# Produces artifacts/*.joblib consumed by hybrid_recommender.py.
# ============================================================
import joblib
import numpy as np
import pandas as pd
from pathlib import Path

from surprise import Dataset, Reader, SVD
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import MultiLabelBinarizer
import lightgbm as lgb

from sqlalchemy import select
from app.database import SessionLocal
from app.models import Movie, Series, MovieRating, SeriesRating

ARTIFACT_DIR = Path(__file__).parent / "artifacts"
ARTIFACT_DIR.mkdir(exist_ok=True)


def load_ratings_dataframe(db):
    """Combine movie + series ratings into one long dataframe with a unified item key."""
    rows = []
    for r in db.execute(select(MovieRating)).scalars().all():
        rows.append({"user": str(r.user_id), "item": f"movie_{r.movie_id}", "rating": r.rating})
    for r in db.execute(select(SeriesRating)).scalars().all():
        rows.append({"user": str(r.user_id), "item": f"series_{r.series_id}", "rating": r.rating})
    return pd.DataFrame(rows)


def train_svd(ratings_df):
    """Collaborative filtering component (Surprise SVD)."""
    reader = Reader(rating_scale=(1, 10))
    data = Dataset.load_from_df(ratings_df[["user", "item", "rating"]], reader)
    trainset = data.build_full_trainset()
    model = SVD(n_factors=50, n_epochs=20, random_state=42)
    model.fit(trainset)
    return model


def build_item_features(db):
    """
    Content feature vectors for KNN — one-hot encoded genres, keyed by
    (item_type, item_id), used for "More Like This" similarity.
    """
    movies = db.execute(select(Movie)).scalars().all()
    series_list = db.execute(select(Series)).scalars().all()

    records = []
    keys = []
    for m in movies:
        records.append(m.genres or [])
        keys.append(("movie", m.id))
    for s in series_list:
        records.append(s.genres or [])
        keys.append(("series", s.id))

    mlb = MultiLabelBinarizer()
    matrix = mlb.fit_transform(records)
    df = pd.DataFrame(matrix, index=pd.MultiIndex.from_tuples(keys), columns=mlb.classes_)
    return df


def train_knn(item_features_df):
    """Item-item content similarity (KNN over genre vectors)."""
    knn = NearestNeighbors(metric="cosine", algorithm="brute")
    knn.fit(item_features_df.values)
    return knn


def build_lgbm_training_set(db, ratings_df, svd_model):
    """
    Builds a ranking training set: for each (user, item, actual_rating),
    compute the same features the serving path uses (svd_score, popularity,
    avg_rating, rating_count, is_movie), with actual_rating as the label.
    """
    movie_lookup = {m.id: m for m in db.execute(select(Movie)).scalars().all()}
    series_lookup = {s.id: s for s in db.execute(select(Series)).scalars().all()}

    rows, labels = [], []
    for _, r in ratings_df.iterrows():
        item_type, item_id = r["item"].split("_")
        item_id = int(item_id)
        item = movie_lookup.get(item_id) if item_type == "movie" else series_lookup.get(item_id)
        if not item:
            continue
        svd_score = svd_model.predict(r["user"], r["item"]).est
        rows.append({
            "svd_score": svd_score,
            "popularity": float(item.popularity or 0),
            "avg_rating": float(item.avg_rating or 0),
            "rating_count": item.rating_count or 0,
            "is_movie": 1 if item_type == "movie" else 0,
        })
        labels.append(r["rating"])
    return pd.DataFrame(rows), np.array(labels)


def train_lgbm(X, y):
    """Ranking/regression layer that re-orders SVD+KNN candidates using extra signal."""
    train_data = lgb.Dataset(X, label=y)
    params = {
        "objective": "regression",
        "metric": "rmse",
        "learning_rate": 0.05,
        "num_leaves": 15,
        "verbose": -1,
    }
    model = lgb.train(params, train_data, num_boost_round=100)
    return model


def main():
    db = SessionLocal()
    try:
        ratings_df = load_ratings_dataframe(db)
        if len(ratings_df) < 20:
            print(f"Only {len(ratings_df)} ratings found — need at least 20 to train meaningfully. "
                  "Seed more sample ratings first.")
            return

        print(f"Training on {len(ratings_df)} ratings...")

        svd_model = train_svd(ratings_df)
        joblib.dump(svd_model, ARTIFACT_DIR / "svd_model.joblib")
        print("✓ SVD model trained and saved.")

        item_features = build_item_features(db)
        joblib.dump(item_features, ARTIFACT_DIR / "item_features.joblib")
        knn_model = train_knn(item_features)
        joblib.dump(knn_model, ARTIFACT_DIR / "knn_model.joblib")
        print("✓ KNN item-similarity model trained and saved.")

        X, y = build_lgbm_training_set(db, ratings_df, svd_model)
        if len(X) >= 20:
            lgbm_model = train_lgbm(X, y)
            joblib.dump(lgbm_model, ARTIFACT_DIR / "lgbm_model.joblib")
            print("✓ LightGBM ranking model trained and saved.")
        else:
            print("Not enough rows to train LightGBM ranker — skipping (SVD+KNN will still serve).")

        print(f"\nAll artifacts saved to {ARTIFACT_DIR}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
