# Settings come from environment variables (or .env). Validated at startup.
from functools import lru_cache
import re
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    env: str = "dev"  # dev | test | prod
    database_url: str = "postgresql+asyncpg://webchat:webchat@localhost:5432/webchat"
    mongo_url: str = "mongodb://localhost:27017"
    mongo_db: str = "webchat"
    jwt_secret: str = "change-me"
    access_minutes: int = 15
    refresh_days: int = 7
    signup_minutes: int = 15
    allowed_origins: str = "http://localhost:5173"

    # Optional 6-to-9-digit verification code for testing email signup without an email provider
    fallback_otp: str = ""

    # Google Sign-In (set GOOGLE_CLIENT_ID in .env)
    google_client_id: str = ""

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @model_validator(mode="after")
    def _validate_settings(self):
        if self.fallback_otp and not re.fullmatch(r"\d{6,9}", self.fallback_otp):
            raise ValueError("FALLBACK_OTP must be 6 to 9 digits")
        if self.env == "prod":
            weak_secrets = {"change-me", "change-me-to-a-long-random-string"}
            if self.jwt_secret in weak_secrets or len(self.jwt_secret) < 32:
                raise ValueError("JWT_SECRET must be a strong 32+ character random string in prod")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
