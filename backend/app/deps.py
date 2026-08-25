# ============================================================
# Shared FastAPI dependencies — resolves the current user (or
# None for guests) from the Supabase JWT in the Authorization
# header, and an admin-only guard for admin routes.
#
# IMPORTANT: role is always looked up fresh from the `users`
# table in the database, NOT trusted from the JWT payload.
# Supabase-issued tokens carry a generic Postgres role
# (e.g. "authenticated"), not our app-level user/admin
# distinction, so we must check the actual users.role column.
# ============================================================
from typing import Optional
from fastapi import Header, HTTPException, status
from jose import jwt, JWTError

from app.config import settings
from app.database import supabase_client


def _lookup_app_role(user_id: str) -> str:
    """Fetch the app-level role ('user' or 'admin') from public.users."""
    try:
        result = supabase_client.table("users").select("role").eq("id", user_id).execute()
        if result.data:
            return result.data[0].get("role", "user")
    except Exception:
        pass
    return "user"


async def get_current_user_optional(authorization: Optional[str] = Header(None)):
    """
    Returns {"id": ..., "role": ...} if a valid bearer token is present
    (role always freshly looked up from the database), otherwise None
    for guests. Never raises for guests — routes decide what guests
    are allowed to do.
    """
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ", 1)[1]

    user_id = None
    try:
        # Our own WhatsApp-issued JWTs, verified locally.
        payload = jwt.decode(
            token, settings.jwt_secret, algorithms=[settings.jwt_algorithm],
            options={"verify_aud": False},
        )
        user_id = payload.get("sub")
    except JWTError:
        # Supabase-issued JWTs (Google/Facebook OAuth) — verify via Supabase.
        try:
            user = supabase_client.auth.get_user(token)
            user_id = user.user.id
        except Exception:
            return None

    if not user_id:
        return None

    return {"id": user_id, "role": _lookup_app_role(user_id)}


async def require_user(authorization: Optional[str] = Header(None)):
    """Raises 401 if no valid logged-in user is present. Used on rating routes."""
    user = await get_current_user_optional(authorization)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign in to rate content.")
    return user


async def require_admin(authorization: Optional[str] = Header(None)):
    """Raises 403 unless the current user has role='admin'."""
    user = await require_user(authorization)
    if user.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required.")
    return user
