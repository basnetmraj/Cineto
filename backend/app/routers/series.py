# ============================================================
# Series router — returns a series with its seasons/episodes
# nested, including the current user's per-episode ratings.
# ============================================================
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select, and_

from app.database import get_db
from app.models import Series, Season, Episode, SeriesRating, EpisodeRating
from app.deps import get_current_user_optional

router = APIRouter()


@router.get("/{series_id}")
def get_series(series_id: int, db: Session = Depends(get_db), user=Depends(get_current_user_optional)):
    series = db.execute(
        select(Series)
        .options(selectinload(Series.seasons).selectinload(Season.episodes))
        .where(Series.id == series_id)
    ).scalar_one_or_none()

    if not series:
        raise HTTPException(status_code=404, detail="Series not found")

    user_series_rating = None
    user_episode_ratings = {}
    if user:
        r = db.execute(
            select(SeriesRating).where(
                and_(SeriesRating.series_id == series_id, SeriesRating.user_id == user["id"])
            )
        ).scalar_one_or_none()
        user_series_rating = r.rating if r else None

        ep_ratings = db.execute(
            select(EpisodeRating).where(EpisodeRating.user_id == user["id"])
        ).scalars().all()
        user_episode_ratings = {er.episode_id: er.rating for er in ep_ratings}

    seasons_out = []
    for season in sorted(series.seasons, key=lambda s: s.season_number):
        episodes_out = []
        for ep in sorted(season.episodes, key=lambda e: e.episode_number):
            episodes_out.append({
                "id": ep.id,
                "episode_number": ep.episode_number,
                "title": ep.title,
                "overview": ep.overview,
                "still_url": ep.still_url,
                "avg_rating": float(ep.avg_rating or 0),
                "rating_count": ep.rating_count,
                "user_rating": user_episode_ratings.get(ep.id),
            })
        seasons_out.append({
            "season_number": season.season_number,
            "title": season.title,
            "episodes": episodes_out,
        })

    return {
        "id": series.id,
        "title": series.title,
        "overview": series.overview,
        "poster_url": series.poster_url,
        "backdrop_url": series.backdrop_url,
        "first_air_date": series.first_air_date,
        "status": series.status,
        "genres": series.genres,
        "avg_rating": float(series.avg_rating or 0),
        "rating_count": series.rating_count,
        "user_rating": user_series_rating,
        "seasons": seasons_out,
    }
