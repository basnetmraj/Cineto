# ============================================================
# Movies router — fetch single movie + combined browse endpoint
# (movies + series) used by the frontend's /browse page.
# ============================================================
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import select, and_

from app.database import get_db
from app.models import Movie, Series, MovieRating
from app.deps import get_current_user_optional

router = APIRouter()


@router.get("/{movie_id}")
def get_movie(movie_id: int, db: Session = Depends(get_db), user=Depends(get_current_user_optional)):
    movie = db.get(Movie, movie_id)
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")

    user_rating = None
    if user:
        r = db.execute(
            select(MovieRating).where(
                and_(MovieRating.movie_id == movie_id, MovieRating.user_id == user["id"])
            )
        ).scalar_one_or_none()
        user_rating = r.rating if r else None

    return {
        "id": movie.id,
        "title": movie.title,
        "overview": movie.overview,
        "poster_url": movie.poster_url,
        "backdrop_url": movie.backdrop_url,
        "release_date": movie.release_date,
        "runtime_minutes": movie.runtime_minutes,
        "genres": movie.genres,
        "avg_rating": float(movie.avg_rating or 0),
        "rating_count": movie.rating_count,
        "user_rating": user_rating,
    }


def _serialize_card(item, item_type):
    year = None
    date_field = getattr(item, "release_date", None) or getattr(item, "first_air_date", None)
    if date_field:
        year = date_field.year
    return {
        "id": item.id,
        "type": item_type,
        "title": item.title,
        "poster_url": item.poster_url,
        "backdrop_url": item.backdrop_url,
        "avg_rating": float(item.avg_rating or 0),
        "year": year,
    }


# Mounted at /api/browse via main.py include (see note below) — kept here
# alongside movies for cohesion since it queries both movies & series.
browse_router = APIRouter()


@browse_router.get("/browse")
def browse(
    db: Session = Depends(get_db),
    q: Optional[str] = Query(None, description="Free-text title search"),
    country: Optional[str] = Query(None),
    genre: Optional[str] = Query(None),
    year: Optional[int] = Query(None),
    min_rating: Optional[float] = Query(None),
    type: Optional[str] = Query(None, description="movie | series | empty for both"),
):
    """Combined browse across movies & series with title search + country/genre/year/rating filters."""
    results = []

    if type in (None, "", "movie"):
        query = select(Movie)
        if q:
            query = query.where(Movie.title.ilike(f"%{q}%"))
        if country:
            query = query.where(Movie.country_id == int(country))
        if genre:
            query = query.where(Movie.genres.any(genre))
        if year:
            query = query.where(Movie.release_date.between(f"{year}-01-01", f"{year}-12-31"))
        if min_rating:
            query = query.where(Movie.avg_rating >= min_rating)
        movies = db.execute(query.order_by(Movie.popularity.desc()).limit(60)).scalars().all()
        results += [_serialize_card(m, "movie") for m in movies]

    if type in (None, "", "series"):
        query = select(Series)
        if q:
            query = query.where(Series.title.ilike(f"%{q}%"))
        if country:
            query = query.where(Series.country_id == int(country))
        if genre:
            query = query.where(Series.genres.any(genre))
        if year:
            query = query.where(Series.first_air_date.between(f"{year}-01-01", f"{year}-12-31"))
        if min_rating:
            query = query.where(Series.avg_rating >= min_rating)
        series_list = db.execute(query.order_by(Series.popularity.desc()).limit(60)).scalars().all()
        results += [_serialize_card(s, "series") for s in series_list]

    return results
