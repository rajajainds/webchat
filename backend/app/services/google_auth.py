# Verifies Google OAuth access tokens or ID tokens directly with Google over HTTPS.
import hmac
import httpx
from fastapi import HTTPException
from app.config import settings

_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"
_VALID_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


def _matches_client(value: str | None) -> bool:
    cid = settings.google_client_id.strip()
    return bool(cid and value and hmac.compare_digest(value.strip(), cid))


async def verify_google_user(*, access_token: str | None = None, credential: str | None = None) -> dict:
    """Validate a Google token against GOOGLE_CLIENT_ID and return verified user profile fields."""
    if not settings.google_client_id.strip():
        raise HTTPException(503, "Google Sign-In is not configured. Set GOOGLE_CLIENT_ID in backend .env.")

    async with httpx.AsyncClient(timeout=8.0) as client:
        if credential:
            res = await client.get(_TOKENINFO_URL, params={"id_token": credential})
            if res.status_code != 200:
                raise HTTPException(401, "Invalid or expired Google credential")
            info = res.json()
            if info.get("iss") not in _VALID_ISSUERS or not _matches_client(info.get("aud")):
                raise HTTPException(401, "Google token audience mismatch")
            if str(info.get("email_verified")).lower() != "true":
                raise HTTPException(401, "Google account email is not verified")
            email = (info.get("email") or "").strip().lower()
            if not email:
                raise HTTPException(401, "Google account did not return an email")
            return {
                "email": email,
                "first_name": (info.get("given_name") or "")[:50] or None,
                "last_name": (info.get("family_name") or "")[:50] or None,
            }

        # Verify access_token audience first, then fetch verified profile info.
        ti = await client.get(_TOKENINFO_URL, params={"access_token": access_token})
        if ti.status_code != 200:
            raise HTTPException(401, "Invalid or expired Google token")
        tinfo = ti.json()
        if not (_matches_client(tinfo.get("aud")) or _matches_client(tinfo.get("azp"))):
            raise HTTPException(401, "Google token audience mismatch")

        ui = await client.get(_USERINFO_URL, headers={"Authorization": f"Bearer {access_token}"})
        if ui.status_code != 200:
            raise HTTPException(401, "Could not fetch Google user profile")
        uinfo = ui.json()
        if uinfo.get("email_verified") is not True:
            raise HTTPException(401, "Google account email is not verified")
        email = (uinfo.get("email") or "").strip().lower()
        if not email:
            raise HTTPException(401, "Google account did not return an email")
        return {
            "email": email,
            "first_name": (uinfo.get("given_name") or "")[:50] or None,
            "last_name": (uinfo.get("family_name") or "")[:50] or None,
        }
