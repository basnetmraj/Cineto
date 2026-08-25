# ============================================================
# Auth routes.
# Google & Facebook OAuth are handled almost entirely on the
# frontend via Supabase Auth (supabase.auth.signInWithOAuth),
# so this router mainly implements WhatsApp OTP, since that
# flow needs a server to talk to the OTP provider (Twilio) and
# mint a session token afterwards.
# ============================================================
import random
import time
from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException
from jose import jwt

from app.config import settings
from app.schemas import WhatsAppOtpRequest, WhatsAppOtpVerify, TokenResponse
from app.database import supabase_client

router = APIRouter()

# In-memory OTP store for demo purposes.
# In production, replace with a Redis store (with TTL) so OTPs
# survive across multiple backend instances/restarts.
_otp_store: dict[str, dict] = {}
OTP_TTL_SECONDS = 300


def send_whatsapp_otp(phone: str, otp: str):
    """
    Pluggable OTP sender. Swap this implementation for whichever
    WhatsApp Business API provider you use (Twilio shown here).
    """
    if settings.whatsapp_provider == "twilio":
        from twilio.rest import Client

        client = Client(settings.whatsapp_account_sid, settings.whatsapp_auth_token)
        client.messages.create(
            from_=settings.whatsapp_from_number,
            to=f"whatsapp:{phone}",
            body=f"Your Cineto verification code is {otp}. It expires in 5 minutes.",
        )
    else:
        # Fallback: log to console (useful for local dev without Twilio creds).
        print(f"[DEV] WhatsApp OTP for {phone}: {otp}")


@router.post("/whatsapp/send-otp")
def send_otp(payload: WhatsAppOtpRequest):
    otp = f"{random.randint(100000, 999999)}"
    _otp_store[payload.phone] = {"otp": otp, "expires": time.time() + OTP_TTL_SECONDS}
    try:
        send_whatsapp_otp(payload.phone, otp)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to send OTP: {e}")
    return {"message": "OTP sent"}


@router.post("/whatsapp/verify-otp", response_model=TokenResponse)
def verify_otp(payload: WhatsAppOtpVerify):
    record = _otp_store.get(payload.phone)
    if not record or record["expires"] < time.time():
        raise HTTPException(status_code=400, detail="OTP expired or not found. Please request a new one.")
    if record["otp"] != payload.otp:
        raise HTTPException(status_code=400, detail="Incorrect OTP.")

    _otp_store.pop(payload.phone, None)

    # Find or create a `users` row for this phone number, then issue our
    # own short-lived JWT (frontend stores it and sends it as Bearer token).
    existing = supabase_client.table("users").select("*").eq("phone", payload.phone).execute()
    if existing.data:
        user_id = existing.data[0]["id"]
    else:
        # NOTE: in production, first create a matching auth.users row via
        # supabase_client.auth.admin.create_user(...) so foreign keys hold,
        # then insert into public.users with the same id.
        created = supabase_client.table("users").insert({
            "phone": payload.phone,
            "auth_provider": "whatsapp",
            "role": "user",
        }).execute()
        user_id = created.data[0]["id"]

    expire = datetime.utcnow() + timedelta(minutes=settings.jwt_expire_minutes)
    token = jwt.encode(
        {"sub": str(user_id), "role": "user", "exp": expire},
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )
    return TokenResponse(access_token=token)
