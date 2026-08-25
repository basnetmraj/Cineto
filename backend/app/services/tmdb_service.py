# ============================================================
# TMDB API client — fetches movies/series metadata, posters,
# and episodes, then upserts them into the local database.
# Docs: https://developer.themoviedb.org/reference/intro/getting-started
# ============================================================
import httpx
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.config import settings
from app.models import Movie, Series, Season, Episode, Country


class TMDBService:
    def __init__(self):
        self.base_url = settings.tmdb_base_url
        self.api_key = settings.tmdb_api_key
        self.image_base = settings.tmdb_image_base_url

    def _get(self, path: str, params: dict = None):
        params = params or {}
        params["api_key"] = self.api_key
        with httpx.Client(timeout=15) as client:
            resp = client.get(f"{self.base_url}{path}", params=params)
            resp.raise_for_status()
            return resp.json()

    def _poster(self, path):
        return f"{self.image_base}{path}" if path else None

    def _get_or_create_country(self, db: Session, country_name: str) -> Country:
        country = db.execute(select(Country).where(Country.name == country_name)).scalar_one_or_none()
        if not country:
            # Minimal fallback — admins should pre-seed countries via schema.sql
            country = Country(name=country_name, iso_code=country_name[:2].upper())
            db.add(country)
            db.commit()
            db.refresh(country)
        return country

    # ------------------------------------------------------------------
    def sync_movies(self, db: Session, country_name: str, pages: int = 1):
        """Fetch popular movies for a country (via TMDB `with_origin_country`) and upsert."""
        country = self._get_or_create_country(db, country_name)
        # NOTE: iso_code should be a real ISO 3166-1 alpha-2 code for TMDB's filter to work.
        synced = 0
        for page in range(1, pages + 1):
            data = self._get("/discover/movie", {
                "with_origin_country": country.iso_code,
                "sort_by": "popularity.desc",
                "page": page,
            })
            for m in data.get("results", []):
                existing = db.execute(select(Movie).where(Movie.tmdb_id == m["id"])).scalar_one_or_none()
                fields = dict(
                    tmdb_id=m["id"],
                    title=m.get("title"),
                    original_title=m.get("original_title"),
                    overview=m.get("overview"),
                    poster_url=self._poster(m.get("poster_path")),
                    backdrop_url=self._poster(m.get("backdrop_path")),
                    release_date=m.get("release_date") or None,
                    country_id=country.id,
                    language=m.get("original_language"),
                    popularity=m.get("popularity", 0),
                )
                if existing:
                    for k, v in fields.items():
                        setattr(existing, k, v)
                else:
                    db.add(Movie(**fields))
                synced += 1
            db.commit()
        return {"synced": synced, "content_type": "movie", "country": country_name}

    # ------------------------------------------------------------------
    def sync_series(self, db: Session, country_name: str, pages: int = 1):
        """Fetch popular TV series for a country, plus seasons + episodes."""
        country = self._get_or_create_country(db, country_name)
        synced = 0
        for page in range(1, pages + 1):
            data = self._get("/discover/tv", {
                "with_origin_country": country.iso_code,
                "sort_by": "popularity.desc",
                "page": page,
            })
            for s in data.get("results", []):
                existing = db.execute(select(Series).where(Series.tmdb_id == s["id"])).scalar_one_or_none()
                fields = dict(
                    tmdb_id=s["id"],
                    title=s.get("name"),
                    original_title=s.get("original_name"),
                    overview=s.get("overview"),
                    poster_url=self._poster(s.get("poster_path")),
                    backdrop_url=self._poster(s.get("backdrop_path")),
                    first_air_date=s.get("first_air_date") or None,
                    country_id=country.id,
                    language=s.get("original_language"),
                    popularity=s.get("popularity", 0),
                )
                if existing:
                    series_obj = existing
                    for k, v in fields.items():
                        setattr(series_obj, k, v)
                else:
                    series_obj = Series(**fields)
                    db.add(series_obj)
                db.commit()
                db.refresh(series_obj)

                self._sync_seasons_and_episodes(db, series_obj)
                synced += 1
        return {"synced": synced, "content_type": "series", "country": country_name}

    def _sync_seasons_and_episodes(self, db: Session, series_obj: Series):
        """Pull full season/episode detail for one series (called per-series to stay within rate limits)."""
        detail = self._get(f"/tv/{series_obj.tmdb_id}")
        for season_summary in detail.get("seasons", []):
            season_number = season_summary["season_number"]
            existing_season = db.execute(
                select(Season).where(
                    Season.series_id == series_obj.id, Season.season_number == season_number
                )
            ).scalar_one_or_none()
            season_fields = dict(
                series_id=series_obj.id,
                season_number=season_number,
                title=season_summary.get("name"),
                overview=season_summary.get("overview"),
                poster_url=self._poster(season_summary.get("poster_path")),
                air_date=season_summary.get("air_date") or None,
            )
            if existing_season:
                season_obj = existing_season
                for k, v in season_fields.items():
                    setattr(season_obj, k, v)
            else:
                season_obj = Season(**season_fields)
                db.add(season_obj)
            db.commit()
            db.refresh(season_obj)

            season_detail = self._get(f"/tv/{series_obj.tmdb_id}/season/{season_number}")
            for ep in season_detail.get("episodes", []):
                existing_ep = db.execute(
                    select(Episode).where(
                        Episode.season_id == season_obj.id,
                        Episode.episode_number == ep["episode_number"],
                    )
                ).scalar_one_or_none()
                ep_fields = dict(
                    season_id=season_obj.id,
                    episode_number=ep["episode_number"],
                    title=ep.get("name"),
                    overview=ep.get("overview"),
                    still_url=self._poster(ep.get("still_path")),
                    air_date=ep.get("air_date") or None,
                    runtime_minutes=ep.get("runtime"),
                )
                if existing_ep:
                    for k, v in ep_fields.items():
                        setattr(existing_ep, k, v)
                else:
                    db.add(Episode(**ep_fields))
            db.commit()
