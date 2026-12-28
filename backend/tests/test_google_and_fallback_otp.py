import uuid
import pytest
from app.config import Settings, settings
from app.routers import auth as auth_router
from app.services import google_auth


def new_email():
    return f"{uuid.uuid4().hex[:8]}@example.com"


def test_fallback_otp_works_every_time(client, monkeypatch):
    monkeypatch.setattr(settings, "fallback_otp", "987654321")

    for _ in range(2):
        email = new_email()
        assert client.post("/api/auth/register", json={"email": email}).status_code == 202
        # Wrong code fails
        assert client.post("/api/auth/verify-otp", json={"email": email, "code": "000000"}).status_code == 400
        # 9-digit fallback code succeeds repeatedly
        v = client.post("/api/auth/verify-otp", json={"email": email, "code": "987654321"})
        assert v.status_code == 200
        assert "signup_token" in v.json()


def test_prod_rejects_default_dev_code_when_fallback_unset(client, monkeypatch):
    monkeypatch.setattr(settings, "env", "prod")
    monkeypatch.setattr(settings, "fallback_otp", "")
    email = new_email()
    assert client.post("/api/auth/register", json={"email": email}).status_code == 202
    assert client.post("/api/auth/verify-otp", json={"email": email, "code": "123456"}).status_code == 400


def test_fallback_otp_must_be_six_to_nine_digits():
    assert Settings(env="dev", fallback_otp="123456789").fallback_otp == "123456789"
    with pytest.raises(ValueError):
        Settings(env="dev", fallback_otp="1234")
    with pytest.raises(ValueError):
        Settings(env="dev", fallback_otp="1234567890")


def test_google_auth_config_and_unconfigured_guard(client, monkeypatch):
    monkeypatch.setattr(settings, "google_client_id", "")
    cfg = client.get("/api/auth/config")
    assert cfg.status_code == 200 and cfg.json() == {"google_client_id": None}

    res = client.post("/api/auth/google", json={"access_token": "fake"})
    assert res.status_code == 503


def test_google_signin_creates_user_and_blocks_password_login(client, monkeypatch):
    monkeypatch.setattr(settings, "google_client_id", "test-google-client-id.apps.googleusercontent.com")
    cfg = client.get("/api/auth/config")
    assert cfg.json() == {"google_client_id": "test-google-client-id.apps.googleusercontent.com"}

    email = new_email()

    async def fake_verify(*, access_token=None, credential=None):
        assert access_token == "valid-google-access-token"
        return {"email": email, "first_name": "Asha", "last_name": "Verma"}

    monkeypatch.setattr(auth_router, "verify_google_user", fake_verify)

    res = client.post("/api/auth/google", json={"access_token": "valid-google-access-token"})
    assert res.status_code == 200
    tok = res.json()["access_token"]

    me = client.get("/api/users/me", headers={"Authorization": f"Bearer {tok}"}).json()
    assert me["email"] == email
    assert me["first_name"] == "Asha"
    assert me["last_name"] == "Verma"
    assert me["profile_complete"] is False  # still picks unique @username on /profile

    # Password login must not work on a Google-only account
    assert client.post("/api/auth/login", json={"identifier": email, "password": "!google"}).status_code == 401
    assert client.post("/api/auth/login", json={"identifier": email, "password": "anypass123"}).status_code == 401

    # Signing in again with Google logs into the same user
    res2 = client.post("/api/auth/google", json={"access_token": "valid-google-access-token"})
    assert res2.status_code == 200


def test_google_verify_rejects_wrong_audience_and_unverified_email(monkeypatch):
    import asyncio
    from fastapi import HTTPException

    monkeypatch.setattr(settings, "google_client_id", "expected-client-id")

    class FakeResp:
        def __init__(self, status_code, data):
            self.status_code = status_code
            self._data = data

        def json(self):
            return self._data

    class FakeClient:
        def __init__(self, responses):
            self.responses = responses

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url, **kwargs):
            return self.responses.pop(0)

    # Wrong audience on ID token
    monkeypatch.setattr(
        google_auth.httpx,
        "AsyncClient",
        lambda **kw: FakeClient([FakeResp(200, {"iss": "https://accounts.google.com", "aud": "wrong-client-id", "email_verified": "true", "email": "a@b.com"})]),
    )
    with pytest.raises(HTTPException) as exc:
        asyncio.run(google_auth.verify_google_user(credential="jwt"))
    assert exc.value.status_code == 401

    # Unverified email on access token
    monkeypatch.setattr(
        google_auth.httpx,
        "AsyncClient",
        lambda **kw: FakeClient([
            FakeResp(200, {"aud": "expected-client-id"}),
            FakeResp(200, {"email": "a@b.com", "email_verified": False}),
        ]),
    )
    with pytest.raises(HTTPException) as exc2:
        asyncio.run(google_auth.verify_google_user(access_token="tok"))
    assert exc2.value.status_code == 401
