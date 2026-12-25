# Email OTP. Standard 6-digit SMTP OTP with optional FALLBACK_OTP from .env.
#   EmailOtp - generates, stores, and emails a 6-digit code via SMTP
#   DevOtp   - local/fallback mode when SMTP is not configured
import asyncio
import hmac
import logging
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from fastapi import HTTPException
from app.config import settings
from app.db.postgres import SessionLocal
from app.models.user import OtpCode

log = logging.getLogger("otp")
MAX_ATTEMPTS = 5  # wrong tries allowed per code
COOLDOWN_S = 60  # minimum gap between two codes for the same email


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)  # sqlite (tests) returns naive


def _matches_fallback(code: str) -> bool:
    fb = settings.fallback_otp
    return bool(fb and hmac.compare_digest(code, fb))


# ---------- sending the mail (any SMTP server: Gmail, Brevo, AWS SES, ...) ----------
def _smtp_send_sync(to: str, code: str) -> None:
    msg = EmailMessage()
    msg["Subject"] = "Your WebChat verification code"
    msg["From"] = settings.smtp_from
    msg["To"] = to
    msg.set_content(
        f"Your WebChat verification code is {code}\n\n"
        f"It expires in {settings.otp_minutes} minutes. If you did not ask for it, ignore this email."
    )
    if settings.smtp_port == 465:  # implicit TLS
        server = smtplib.SMTP_SSL(settings.smtp_host, 465, timeout=10)
    else:  # STARTTLS (587)
        server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
        server.starttls()
    with server:
        if settings.smtp_user:
            server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(msg)


async def _smtp_send(to: str, code: str) -> None:
    await asyncio.to_thread(_smtp_send_sync, to, code)  # smtplib blocks, so use a thread


class EmailOtp:
    def __init__(self, sender=None) -> None:
        self.sender = sender or _smtp_send  # tests pass a fake sender

    @staticmethod
    def _digest(email: str, code: str) -> str:
        # Keyed hash: a leaked table alone cannot be used to guess codes offline.
        return hmac.new(settings.jwt_secret.encode(), f"{email}:{code}".encode(), "sha256").hexdigest()

    async def send(self, email: str) -> None:
        now = _now()
        code = f"{secrets.randbelow(10**6):06d}"  # secure random, always 6 digits
        try:
            async with SessionLocal() as db:
                row = await db.get(OtpCode, email)
                if row and (now - _utc(row.sent_at)).total_seconds() < COOLDOWN_S:
                    raise HTTPException(429, "Please wait a minute before asking for a new code.")
                if row:  # a new code replaces the old one
                    row.code_hash, row.attempts = self._digest(email, code), 0
                    row.sent_at, row.expires_at = now, now + timedelta(minutes=settings.otp_minutes)
                else:
                    db.add(OtpCode(email=email, code_hash=self._digest(email, code), sent_at=now,
                                   expires_at=now + timedelta(minutes=settings.otp_minutes)))
                await db.commit()
            await self.sender(email, code)
        except HTTPException:
            raise
        except Exception as e:
            log.warning("email send failed: %s", type(e).__name__)
            try:
                async with SessionLocal() as db:  # clean up failed send so user can retry immediately
                    row = await db.get(OtpCode, email)
                    if row:
                        await db.delete(row)
                        await db.commit()
            except Exception:
                pass
            if settings.fallback_otp:
                # Universal fallback OTP is configured in .env; allow signup to proceed.
                log.warning("SMTP failed; fallback OTP remains active for %s", email)
                return
            raise HTTPException(503, "Could not send the code. Try again.")

    async def check(self, email: str, code: str) -> bool:
        if _matches_fallback(code):
            return True
        async with SessionLocal() as db:
            row = await db.get(OtpCode, email)
            if not row or _utc(row.expires_at) < _now() or row.attempts >= MAX_ATTEMPTS:
                return False
            row.attempts += 1  # every try counts, right or wrong
            ok = hmac.compare_digest(row.code_hash, self._digest(email, code))
            if ok:
                await db.delete(row)  # one-time: a used code is gone
            await db.commit()
            return ok


class DevOtp:
    async def send(self, email: str) -> None:
        log.info("OTP requested for %s (dev/fallback mode)", email)

    async def check(self, email: str, code: str) -> bool:
        if _matches_fallback(code):
            return True
        if settings.env != "prod":
            return hmac.compare_digest(code, "123456")
        return False


def _pick():
    name = settings.otp_provider
    if name == "auto":
        name = "email" if settings.smtp_host else "dev"
    if name not in ("email", "dev"):
        raise RuntimeError(f"Unsupported OTP_PROVIDER: {name}")
    if name == "dev" and settings.env == "prod" and not settings.fallback_otp:
        raise RuntimeError("DevOtp must not run in prod without FALLBACK_OTP")
    return {"email": EmailOtp, "dev": DevOtp}[name]()


otp = _pick()
