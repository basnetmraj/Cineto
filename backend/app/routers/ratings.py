# ============================================================
# Ratings router — logged-in users only (enforced by require_user).
# Handles movie ratings, whole-series ratings, and per-episode
# ratings. Upserts so re-rating updates the existing row.
# The DB triggers in schema.sql keep avg_rating/rating_count
# in sync automatically after each insert/update/delete.
# ============================================================
import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import select, and_
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.database import get_db
from app.models import MovieRating, SeriesRating, EpisodeRating
from app.schemas import RatingIn
from app.deps import require_user

router = APIRouter()


def _upsert(db: Session, model, filter_col, filter_val, user_id, rating):
    existing = db.execute(
        select(model).where(and_(filter_col == filter_val, model.user_id == user_id))
    ).scalar_one_or_none()
    if existing:
        existing.rating = rating
    else:
        db.add(model(id=uuid.uuid4(), user_id=user_id, rating=rating, **{filter_col.key: filter_val}))
    db.commit()


@router.post("/movie/{movie_id}")
def rate_movie(movie_id: int, payload: RatingIn, db: Session = Depends(get_db), user=Depends(require_user)):
    _upsert(db, MovieRating, MovieRating.movie_id, movie_id, user["id"], payload.rating)
    return {"message": "Rating saved", "movie_id": movie_id, "rating": payload.rating}


@router.post("/series/{series_id}")
def rate_series(series_id: int, payload: RatingIn, db: Session = Depends(get_db), user=Depends(require_user)):
    _upsert(db, SeriesRating, SeriesRating.series_id, series_id, user["id"], payload.rating)
    return {"message": "Rating saved", "series_id": series_id, "rating": payload.rating}


@router.post("/episode/{episode_id}")
def rate_episode(episode_id: int, payload: RatingIn, db: Session = Depends(get_db), user=Depends(require_user)):
    _upsert(db, EpisodeRating, EpisodeRating.episode_id, episode_id, user["id"], payload.rating)
    return {"message": "Rating saved", "episode_id": episode_id, "rating": payload.rating}
