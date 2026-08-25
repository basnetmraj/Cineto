# ============================================================
# Pydantic schemas — request/response shapes for the API.
# Kept separate from ORM models so the API contract is
# explicit and independent of the DB layer.
# ============================================================
from datetime import date, datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, Field


# ---------------- Countries ----------------
class CountryOut(BaseModel):
    id: int
    name: str
    iso_code: str
    flag_emoji: Optional[str] = None
    region: Optional[str] = None

    class Config:
        from_attributes = True


# ---------------- Movies ----------------
class MovieOut(BaseModel):
    id: int
    title: str
    overview: Optional[str] = None
    poster_url: Optional[str] = None
    backdrop_url: Optional[str] = None
    release_date: Optional[date] = None
    runtime_minutes: Optional[int] = None
    genres: List[str] = []
    avg_rating: float = 0
    rating_count: int = 0
    user_rating: Optional[int] = None  # populated per-request if logged in

    class Config:
        from_attributes = True


# ---------------- Series / Seasons / Episodes ----------------
class EpisodeOut(BaseModel):
    id: int
    episode_number: int
    title: Optional[str] = None
    overview: Optional[str] = None
    still_url: Optional[str] = None
    avg_rating: float = 0
    rating_count: int = 0
    user_rating: Optional[int] = None

    class Config:
        from_attributes = True


class SeasonOut(BaseModel):
    season_number: int
    title: Optional[str] = None
    episodes: List[EpisodeOut] = []

    class Config:
        from_attributes = True


class SeriesOut(BaseModel):
    id: int
    title: str
    overview: Optional[str] = None
    poster_url: Optional[str] = None
    backdrop_url: Optional[str] = None
    first_air_date: Optional[date] = None
    status: Optional[str] = None
    genres: List[str] = []
    avg_rating: float = 0
    rating_count: int = 0
    user_rating: Optional[int] = None
    seasons: List[SeasonOut] = []

    class Config:
        from_attributes = True


# ---------------- Ratings ----------------
class RatingIn(BaseModel):
    rating: int = Field(..., ge=1, le=10, description="Rating from 1 to 10")


# ---------------- Auth ----------------
class WhatsAppOtpRequest(BaseModel):
    phone: str


class WhatsAppOtpVerify(BaseModel):
    phone: str
    otp: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------------- Admin ----------------
class TmdbSyncRequest(BaseModel):
    country: str
    content_type: str = Field(..., pattern="^(movie|series)$")
    pages: int = 1


class AnalyticsOut(BaseModel):
    total_movies: int
    total_series: int
    total_users: int
    total_ratings: int


class UserOut(BaseModel):
    id: UUID
    email: Optional[str] = None
    phone: Optional[str] = None
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    auth_provider: str
    role: str

    class Config:
        from_attributes = True


class UserRoleUpdate(BaseModel):
    role: str = Field(..., pattern="^(user|admin)$")


# ---------------- Manual content creation (admin) ----------------
class MovieCreate(BaseModel):
    title: str
    overview: Optional[str] = None
    poster_url: Optional[str] = None
    backdrop_url: Optional[str] = None
    release_date: Optional[date] = None
    runtime_minutes: Optional[int] = None
    country_id: Optional[int] = None
    genres: List[str] = []
    director: Optional[str] = None
    cast_members: List[str] = []
    language: Optional[str] = None


class MovieUpdate(MovieCreate):
    title: Optional[str] = None


class SeriesCreate(BaseModel):
    title: str
    overview: Optional[str] = None
    poster_url: Optional[str] = None
    backdrop_url: Optional[str] = None
    first_air_date: Optional[date] = None
    status: Optional[str] = None
    country_id: Optional[int] = None
    genres: List[str] = []
    director: Optional[str] = None
    cast_members: List[str] = []
    language: Optional[str] = None


class SeriesUpdate(SeriesCreate):
    title: Optional[str] = None


class SeasonCreate(BaseModel):
    season_number: int
    title: Optional[str] = None
    overview: Optional[str] = None
    poster_url: Optional[str] = None
    air_date: Optional[date] = None


class EpisodeCreate(BaseModel):
    episode_number: int
    title: Optional[str] = None
    overview: Optional[str] = None
    still_url: Optional[str] = None
    air_date: Optional[date] = None
    runtime_minutes: Optional[int] = None


class EpisodeUpdate(EpisodeCreate):
    episode_number: Optional[int] = None


# ---------------- Movie/Series Comments ----------------
class CommentIn(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class CommentOut(BaseModel):
    id: UUID
    content: str
    created_at: datetime
    user_id: UUID
    user_display_name: Optional[str] = None
    user_avatar_url: Optional[str] = None
    is_own: bool = False

    class Config:
        from_attributes = True


# ---------------- Community ("The Screening Room") ----------------
class PostCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=3000)
    image_url: Optional[str] = None
    movie_id: Optional[int] = None
    series_id: Optional[int] = None


class PostOut(BaseModel):
    id: UUID
    content: str
    image_url: Optional[str] = None
    movie_id: Optional[int] = None
    series_id: Optional[int] = None
    like_count: int = 0
    dislike_count: int = 0
    comment_count: int = 0
    created_at: datetime
    user_id: UUID
    user_display_name: Optional[str] = None
    user_avatar_url: Optional[str] = None
    my_reaction: Optional[str] = None  # 'like' | 'dislike' | None
    is_own: bool = False
    linked_title: Optional[str] = None  # title of the referenced movie/series, if any

    class Config:
        from_attributes = True


class ReactionIn(BaseModel):
    reaction: str = Field(..., pattern="^(like|dislike)$")


class PostCommentIn(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)


class PostCommentOut(BaseModel):
    id: UUID
    content: str
    created_at: datetime
    user_id: UUID
    user_display_name: Optional[str] = None
    user_avatar_url: Optional[str] = None
    is_own: bool = False

    class Config:
        from_attributes = True


# ---------------- Comments (movies/series) ----------------
class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class CommentOut(BaseModel):
    id: UUID
    user_id: UUID
    content: str
    created_at: datetime
    user_display_name: Optional[str] = None
    user_avatar_url: Optional[str] = None
    is_own: bool = False

    class Config:
        from_attributes = True


# ---------------- The Marquee (community posts) ----------------
class PostCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)
    image_url: Optional[str] = None
    movie_id: Optional[int] = None
    series_id: Optional[int] = None


class PostOut(BaseModel):
    id: UUID
    user_id: UUID
    content: str
    image_url: Optional[str] = None
    movie_id: Optional[int] = None
    series_id: Optional[int] = None
    movie_title: Optional[str] = None
    series_title: Optional[str] = None
    like_count: int = 0
    dislike_count: int = 0
    comment_count: int = 0
    created_at: datetime
    user_display_name: Optional[str] = None
    user_avatar_url: Optional[str] = None
    user_reaction: Optional[bool] = None  # True=liked, False=disliked, None=no reaction from current user

    class Config:
        from_attributes = True


class ReactionIn(BaseModel):
    is_like: bool


class PostCommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)
