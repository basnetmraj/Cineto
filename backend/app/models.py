# ============================================================
# SQLAlchemy ORM models — mirror database/schema.sql exactly.
# These are used by the backend for queries/joins; the actual
# DDL (source of truth) lives in database/schema.sql.
# ============================================================
from sqlalchemy import (
    Column, Integer, String, Text, Date, DateTime, Numeric, SmallInteger,
    ForeignKey, ARRAY, Boolean, func
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


class Country(Base):
    __tablename__ = "countries"
    id = Column(Integer, primary_key=True)
    name = Column(Text, unique=True, nullable=False)
    iso_code = Column(String(5), unique=True, nullable=False)
    flag_emoji = Column(Text)
    region = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class User(Base):
    __tablename__ = "users"
    id = Column(UUID(as_uuid=True), primary_key=True)
    email = Column(Text, unique=True)
    phone = Column(Text, unique=True)
    display_name = Column(Text)
    avatar_url = Column(Text)
    auth_provider = Column(Text, nullable=False)
    role = Column(Text, default="user")
    preferred_countries = Column(ARRAY(Integer), default=[])
    preferred_genres = Column(ARRAY(Text), default=[])
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())


class Movie(Base):
    __tablename__ = "movies"
    id = Column(Integer, primary_key=True)
    tmdb_id = Column(Integer, unique=True)
    title = Column(Text, nullable=False)
    original_title = Column(Text)
    overview = Column(Text)
    poster_url = Column(Text)
    backdrop_url = Column(Text)
    release_date = Column(Date)
    runtime_minutes = Column(Integer)
    country_id = Column(Integer, ForeignKey("countries.id"))
    genres = Column(ARRAY(Text), default=[])
    cast_members = Column(ARRAY(Text), default=[])
    director = Column(Text)
    source = Column(Text, default="tmdb")
    language = Column(Text)
    avg_rating = Column(Numeric(3, 1), default=0)
    rating_count = Column(Integer, default=0)
    popularity = Column(Numeric, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    country = relationship("Country")


class Series(Base):
    __tablename__ = "series"
    id = Column(Integer, primary_key=True)
    tmdb_id = Column(Integer, unique=True)
    title = Column(Text, nullable=False)
    original_title = Column(Text)
    overview = Column(Text)
    poster_url = Column(Text)
    backdrop_url = Column(Text)
    first_air_date = Column(Date)
    status = Column(Text)
    country_id = Column(Integer, ForeignKey("countries.id"))
    genres = Column(ARRAY(Text), default=[])
    cast_members = Column(ARRAY(Text), default=[])
    director = Column(Text)
    source = Column(Text, default="tmdb")
    language = Column(Text)
    avg_rating = Column(Numeric(3, 1), default=0)
    rating_count = Column(Integer, default=0)
    popularity = Column(Numeric, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    country = relationship("Country")
    seasons = relationship("Season", backref="series", cascade="all, delete-orphan")


class Season(Base):
    __tablename__ = "seasons"
    id = Column(Integer, primary_key=True)
    series_id = Column(Integer, ForeignKey("series.id", ondelete="CASCADE"))
    season_number = Column(Integer, nullable=False)
    title = Column(Text)
    overview = Column(Text)
    poster_url = Column(Text)
    air_date = Column(Date)

    episodes = relationship("Episode", backref="season", cascade="all, delete-orphan")


class Episode(Base):
    __tablename__ = "episodes"
    id = Column(Integer, primary_key=True)
    season_id = Column(Integer, ForeignKey("seasons.id", ondelete="CASCADE"))
    episode_number = Column(Integer, nullable=False)
    title = Column(Text)
    overview = Column(Text)
    still_url = Column(Text)
    air_date = Column(Date)
    runtime_minutes = Column(Integer)
    avg_rating = Column(Numeric(3, 1), default=0)
    rating_count = Column(Integer, default=0)


class MovieRating(Base):
    __tablename__ = "movie_ratings"
    id = Column(UUID(as_uuid=True), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    movie_id = Column(Integer, ForeignKey("movies.id", ondelete="CASCADE"))
    rating = Column(SmallInteger, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())


class SeriesRating(Base):
    __tablename__ = "series_ratings"
    id = Column(UUID(as_uuid=True), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    series_id = Column(Integer, ForeignKey("series.id", ondelete="CASCADE"))
    rating = Column(SmallInteger, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())


class EpisodeRating(Base):
    __tablename__ = "episode_ratings"
    id = Column(UUID(as_uuid=True), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    episode_id = Column(Integer, ForeignKey("episodes.id", ondelete="CASCADE"))
    rating = Column(SmallInteger, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())


class MovieComment(Base):
    __tablename__ = "movie_comments"
    id = Column(UUID(as_uuid=True), primary_key=True)
    movie_id = Column(Integer, ForeignKey("movies.id", ondelete="CASCADE"))
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class SeriesComment(Base):
    __tablename__ = "series_comments"
    id = Column(UUID(as_uuid=True), primary_key=True)
    series_id = Column(Integer, ForeignKey("series.id", ondelete="CASCADE"))
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class CommunityPost(Base):
    __tablename__ = "community_posts"
    id = Column(UUID(as_uuid=True), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    image_url = Column(Text)
    movie_id = Column(Integer, ForeignKey("movies.id", ondelete="SET NULL"))
    series_id = Column(Integer, ForeignKey("series.id", ondelete="SET NULL"))
    like_count = Column(Integer, default=0)
    dislike_count = Column(Integer, default=0)
    comment_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")
    movie = relationship("Movie")
    series = relationship("Series")


class PostReaction(Base):
    __tablename__ = "post_reactions"
    id = Column(UUID(as_uuid=True), primary_key=True)
    post_id = Column(UUID(as_uuid=True), ForeignKey("community_posts.id", ondelete="CASCADE"))
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    reaction = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class PostComment(Base):
    __tablename__ = "post_comments"
    id = Column(UUID(as_uuid=True), primary_key=True)
    post_id = Column(UUID(as_uuid=True), ForeignKey("community_posts.id", ondelete="CASCADE"))
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


# ============================================================
# Comments on movies/series
# ============================================================
class MovieComment(Base):
    __tablename__ = "movie_comments"
    id = Column(UUID(as_uuid=True), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    movie_id = Column(Integer, ForeignKey("movies.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class SeriesComment(Base):
    __tablename__ = "series_comments"
    id = Column(UUID(as_uuid=True), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    series_id = Column(Integer, ForeignKey("series.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


# ============================================================
# "The Marquee" — community posts, reactions, post comments
# ============================================================
class CommunityPost(Base):
    __tablename__ = "community_posts"
    id = Column(UUID(as_uuid=True), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    image_url = Column(Text)
    movie_id = Column(Integer, ForeignKey("movies.id", ondelete="SET NULL"))
    series_id = Column(Integer, ForeignKey("series.id", ondelete="SET NULL"))
    like_count = Column(Integer, default=0)
    dislike_count = Column(Integer, default=0)
    comment_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")
    movie = relationship("Movie")
    series = relationship("Series")


class PostReaction(Base):
    __tablename__ = "post_reactions"
    id = Column(UUID(as_uuid=True), primary_key=True)
    post_id = Column(UUID(as_uuid=True), ForeignKey("community_posts.id", ondelete="CASCADE"))
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    is_like = Column(Boolean, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class PostComment(Base):
    __tablename__ = "post_comments"
    id = Column(UUID(as_uuid=True), primary_key=True)
    post_id = Column(UUID(as_uuid=True), ForeignKey("community_posts.id", ondelete="CASCADE"))
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")
