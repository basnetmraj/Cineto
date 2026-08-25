# ============================================================
# Admin router — content sync from TMDB, analytics, and basic
# content management. All routes require role='admin' via the
# require_admin dependency.
# ============================================================
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import select, func

from app.database import get_db
from app.models import Movie, Series, Season, Episode, User, MovieRating, SeriesRating, EpisodeRating
from app.schemas import (
    TmdbSyncRequest, AnalyticsOut, UserOut, UserRoleUpdate,
    MovieCreate, MovieUpdate, SeriesCreate, SeriesUpdate,
    SeasonCreate, EpisodeCreate, EpisodeUpdate,
)
from app.deps import require_admin
from app.services.tmdb_service import TMDBService

router = APIRouter()
tmdb = TMDBService()


@router.post("/sync-tmdb")
def sync_tmdb(payload: TmdbSyncRequest, db: Session = Depends(get_db), admin=Depends(require_admin)):
    """
    Pulls movies or series for the given country from TMDB and
    upserts them into the local database (metadata, posters, and
    for series: seasons + episodes too).
    """
    if payload.content_type == "movie":
        result = tmdb.sync_movies(db, country_name=payload.country, pages=payload.pages)
    else:
        result = tmdb.sync_series(db, country_name=payload.country, pages=payload.pages)
    return result


@router.get("/analytics", response_model=AnalyticsOut)
def analytics(db: Session = Depends(get_db), admin=Depends(require_admin)):
    return AnalyticsOut(
        total_movies=db.execute(select(func.count(Movie.id))).scalar() or 0,
        total_series=db.execute(select(func.count(Series.id))).scalar() or 0,
        total_users=db.execute(select(func.count(User.id))).scalar() or 0,
        total_ratings=(
            (db.execute(select(func.count(MovieRating.id))).scalar() or 0)
            + (db.execute(select(func.count(SeriesRating.id))).scalar() or 0)
            + (db.execute(select(func.count(EpisodeRating.id))).scalar() or 0)
        ),
    )


@router.delete("/movies/{movie_id}")
def delete_movie(movie_id: int, db: Session = Depends(get_db), admin=Depends(require_admin)):
    movie = db.get(Movie, movie_id)
    if movie:
        db.delete(movie)
        db.commit()
    return {"message": "deleted", "movie_id": movie_id}


@router.delete("/series/{series_id}")
def delete_series(series_id: int, db: Session = Depends(get_db), admin=Depends(require_admin)):
    series = db.get(Series, series_id)
    if series:
        db.delete(series)
        db.commit()
    return {"message": "deleted", "series_id": series_id}


# ============================================================
# CONTENT MANAGEMENT — list movies/series for the admin table
# ============================================================
@router.get("/movies")
def list_movies(
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
    search: str = Query(None, description="Optional title search"),
    limit: int = Query(50, le=200),
):
    q = select(Movie).order_by(Movie.created_at.desc()).limit(limit)
    if search:
        q = select(Movie).where(Movie.title.ilike(f"%{search}%")).order_by(Movie.created_at.desc()).limit(limit)
    movies = db.execute(q).scalars().all()
    return [
        {
            "id": m.id,
            "title": m.title,
            "poster_url": m.poster_url,
            "release_date": m.release_date,
            "avg_rating": float(m.avg_rating or 0),
            "rating_count": m.rating_count,
        }
        for m in movies
    ]


@router.get("/series")
def list_series(
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
    search: str = Query(None, description="Optional title search"),
    limit: int = Query(50, le=200),
):
    q = select(Series).order_by(Series.created_at.desc()).limit(limit)
    if search:
        q = select(Series).where(Series.title.ilike(f"%{search}%")).order_by(Series.created_at.desc()).limit(limit)
    series_list = db.execute(q).scalars().all()
    return [
        {
            "id": s.id,
            "title": s.title,
            "poster_url": s.poster_url,
            "first_air_date": s.first_air_date,
            "avg_rating": float(s.avg_rating or 0),
            "rating_count": s.rating_count,
        }
        for s in series_list
    ]


# ============================================================
# USER MANAGEMENT — list users, promote/demote admin role
# ============================================================
@router.get("/users", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
    search: str = Query(None, description="Optional email/name search"),
    limit: int = Query(50, le=200),
):
    q = select(User).order_by(User.created_at.desc()).limit(limit)
    if search:
        q = select(User).where(
            (User.email.ilike(f"%{search}%")) | (User.display_name.ilike(f"%{search}%"))
        ).order_by(User.created_at.desc()).limit(limit)
    return db.execute(q).scalars().all()


@router.patch("/users/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: str,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    """Promote a user to admin, or demote an admin back to a regular user."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user_id == admin["id"] and payload.role == "user":
        raise HTTPException(status_code=400, detail="You can't demote yourself.")
    user.role = payload.role
    db.commit()
    db.refresh(user)
    return user


# ============================================================
# MANUAL CONTENT ENTRY — create movies/series by hand, with
# director, cast, poster, plot, etc. — instead of relying only
# on TMDB sync. Series created this way start with zero seasons;
# use the season/episode endpoints below to build them out.
# ============================================================
@router.post("/movies")
def create_movie(payload: MovieCreate, db: Session = Depends(get_db), admin=Depends(require_admin)):
    movie = Movie(**payload.model_dump(), source="manual")
    db.add(movie)
    db.commit()
    db.refresh(movie)
    return movie


@router.patch("/movies/{movie_id}")
def update_movie(movie_id: int, payload: MovieUpdate, db: Session = Depends(get_db), admin=Depends(require_admin)):
    movie = db.get(Movie, movie_id)
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(movie, field, value)
    db.commit()
    db.refresh(movie)
    return movie


@router.post("/series")
def create_series(payload: SeriesCreate, db: Session = Depends(get_db), admin=Depends(require_admin)):
    series = Series(**payload.model_dump(), source="manual")
    db.add(series)
    db.commit()
    db.refresh(series)
    return series


@router.patch("/series/{series_id}")
def update_series(series_id: int, payload: SeriesUpdate, db: Session = Depends(get_db), admin=Depends(require_admin)):
    series = db.get(Series, series_id)
    if not series:
        raise HTTPException(status_code=404, detail="Series not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(series, field, value)
    db.commit()
    db.refresh(series)
    return series


# ------------------------------------------------------------------
# Seasons — manually add a season to a series
# ------------------------------------------------------------------
@router.post("/series/{series_id}/seasons")
def create_season(series_id: int, payload: SeasonCreate, db: Session = Depends(get_db), admin=Depends(require_admin)):
    series = db.get(Series, series_id)
    if not series:
        raise HTTPException(status_code=404, detail="Series not found")
    existing = db.execute(
        select(Season).where(Season.series_id == series_id, Season.season_number == payload.season_number)
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail=f"Season {payload.season_number} already exists.")
    season = Season(series_id=series_id, **payload.model_dump())
    db.add(season)
    db.commit()
    db.refresh(season)
    return season


@router.get("/series/{series_id}/seasons")
def list_seasons(series_id: int, db: Session = Depends(get_db), admin=Depends(require_admin)):
    seasons = db.execute(
        select(Season).where(Season.series_id == series_id).order_by(Season.season_number)
    ).scalars().all()
    return seasons


@router.delete("/seasons/{season_id}")
def delete_season(season_id: int, db: Session = Depends(get_db), admin=Depends(require_admin)):
    season = db.get(Season, season_id)
    if season:
        db.delete(season)
        db.commit()
    return {"message": "deleted", "season_id": season_id}


# ------------------------------------------------------------------
# Episodes — manually add episodes one by one to a season
# ------------------------------------------------------------------
@router.post("/seasons/{season_id}/episodes")
def create_episode(season_id: int, payload: EpisodeCreate, db: Session = Depends(get_db), admin=Depends(require_admin)):
    season = db.get(Season, season_id)
    if not season:
        raise HTTPException(status_code=404, detail="Season not found")
    existing = db.execute(
        select(Episode).where(Episode.season_id == season_id, Episode.episode_number == payload.episode_number)
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail=f"Episode {payload.episode_number} already exists in this season.")
    episode = Episode(season_id=season_id, **payload.model_dump())
    db.add(episode)
    db.commit()
    db.refresh(episode)
    return episode


@router.get("/seasons/{season_id}/episodes")
def list_episodes(season_id: int, db: Session = Depends(get_db), admin=Depends(require_admin)):
    episodes = db.execute(
        select(Episode).where(Episode.season_id == season_id).order_by(Episode.episode_number)
    ).scalars().all()
    return episodes


@router.patch("/episodes/{episode_id}")
def update_episode(episode_id: int, payload: EpisodeUpdate, db: Session = Depends(get_db), admin=Depends(require_admin)):
    episode = db.get(Episode, episode_id)
    if not episode:
        raise HTTPException(status_code=404, detail="Episode not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(episode, field, value)
    db.commit()
    db.refresh(episode)
    return episode


@router.delete("/episodes/{episode_id}")
def delete_episode(episode_id: int, db: Session = Depends(get_db), admin=Depends(require_admin)):
    episode = db.get(Episode, episode_id)
    if episode:
        db.delete(episode)
        db.commit()
    return {"message": "deleted", "episode_id": episode_id}
