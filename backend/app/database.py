# ============================================================
# SQLAlchemy engine/session wired to Supabase Postgres.
# Also exposes a raw Supabase client for auth-related calls.
# ============================================================
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from supabase import create_client, Client

from app.config import settings

# --- SQLAlchemy (used by ORM models / most CRUD routes) ---
engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """FastAPI dependency that yields a DB session and closes it after the request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# --- Supabase client (used for auth / OAuth session verification) ---
supabase_client: Client = create_client(settings.supabase_url, settings.supabase_service_role_key or settings.supabase_anon_key)
