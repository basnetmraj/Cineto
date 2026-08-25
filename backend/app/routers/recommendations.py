# ============================================================
# Recommendation routes.
# - /trending and /top-rated work for guests and users alike
#   (pure aggregate queries, no per-user model needed).
# - /for-you requires login and calls the hybrid AI engine.
# - /more-like-this uses the KNN item-similarity component only.
# ============================================================
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.database import get_db
from app.models import Movie, Series
from app.deps import require_user
from app.ml.hybrid_recommender import HybridRecommender

router = APIRouter()
_recommender = HybridRecommender()  # lazily loads trained artifacts if present


def _card(item, item_type):
    date_field = getattr(item, "release_date", None) or getattr(item, "first_air_date", None)
    return {
        "id": item.id,
        "type": item_type,
        "title": item.title,
        "poster_url": item.poster_url,
        "backdrop_url": item.backdrop_url,
        "overview": item.overview,
        "avg_rating": float(item.avg_rating or 0),
        "year": date_field.year if date_field else None,
    }


@router.get("/trending")
def trending(db: Session = Depends(get_db)):
    """Highest popularity score, regardless of rating volume — good cold-start row."""
    movies = db.execute(select(Movie).order_by(Movie.popularity.desc()).limit(15)).scalars().all()
    series_list = db.execute(select(Series).order_by(Series.popularity.desc()).limit(15)).scalars().all()
    items = [_card(m, "movie") for m in movies] + [_card(s, "series") for s in series_list]
    items.sort(key=lambda x: x["avg_rating"], reverse=True)
    return items[:20]


@router.get("/top-rated")
def top_rated(db: Session = Depends(get_db)):
    """Highest avg_rating among titles with a meaningful number of ratings."""
    movies = db.execute(
        select(Movie).where(Movie.rating_count >= 5).order_by(Movie.avg_rating.desc()).limit(15)
    ).scalars().all()
    series_list = db.execute(
        select(Series).where(Series.rating_count >= 5).order_by(Series.avg_rating.desc()).limit(15)
    ).scalars().all()
    items = [_card(m, "movie") for m in movies] + [_card(s, "series") for s in series_list]
    items.sort(key=lambda x: x["avg_rating"], reverse=True)
    return items[:20]


@router.get("/for-you")
def for_you(db: Session = Depends(get_db), user=Depends(require_user)):
    """
    Personalized recommendations from the hybrid SVD + KNN + LightGBM engine.
    Falls back to Trending if the user has too few ratings for a cold-start
    (the recommender itself handles this — see hybrid_recommender.py).
    """
    ranked_ids = _recommender.recommend_for_user(user_id=user["id"], top_n=20)

    items = []
    for item_type, item_id in ranked_ids:
        obj = db.get(Movie if item_type == "movie" else Series, item_id)
        if obj:
            items.append(_card(obj, item_type))
    return items


@router.get("/more-like-this")
def more_like_this(
    item_type: str = Query(..., pattern="^(movie|series)$"),
    item_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """Content-based KNN similarity — genres/country/cast feature vector."""
    similar_ids = _recommender.similar_items(item_type=item_type, item_id=item_id, top_n=12)
    items = []
    for s_type, s_id in similar_ids:
        obj = db.get(Movie if s_type == "movie" else Series, s_id)
        if obj:
            items.append(_card(obj, s_type))
    return items
