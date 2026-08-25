# ============================================================
# Cineto backend entrypoint.
# Mounts all routers, configures CORS, and exposes /docs.
# Run with: uvicorn main:app --reload --port 8000
# ============================================================
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, countries, movies, series, ratings, recommendations, admin, comments, community
from app.routers.movies import browse_router

app = FastAPI(
    title="Cineto API",
    description="Backend for Cineto — Cinema Without Limits.",
    version="1.0.0",
)

# Allow the Next.js frontend (and any other configured origins) to call the API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# All routes are namespaced under /api to match the frontend's API_BASE.
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(countries.router, prefix="/api/countries", tags=["countries"])
app.include_router(movies.router, prefix="/api/movies", tags=["movies"])
app.include_router(browse_router, prefix="/api", tags=["browse"])  # exposes GET /api/browse
app.include_router(series.router, prefix="/api/series", tags=["series"])
app.include_router(ratings.router, prefix="/api/ratings", tags=["ratings"])
app.include_router(recommendations.router, prefix="/api/recommendations", tags=["recommendations"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])
app.include_router(comments.router, prefix="/api/comments", tags=["comments"])
app.include_router(community.router, prefix="/api/community", tags=["community"])


@app.get("/")
def root():
    """Basic health check / landing endpoint."""
    return {"service": "Cineto API", "status": "ok", "docs": "/docs"}


@app.get("/api/health")
def health():
    return {"status": "healthy"}
