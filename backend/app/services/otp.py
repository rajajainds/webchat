# Verification code helper (uses FALLBACK_OTP from .env; defaults to 123456 in dev/test).
import hmac
import logging
from app.config import settings

log = logging.getLogger("otp")


class FallbackOtp:
    async def send(self, email: str) -> None:
        log.info("Verification code requested for %s", email)

    async def check(self, email: str, code: str) -> bool:
        if settings.fallback_otp:
            return hmac.compare_digest(code, settings.fallback_otp)
        if settings.env != "prod":
            return hmac.compare_digest(code, "123456")
        return False


otp = FallbackOtp()
