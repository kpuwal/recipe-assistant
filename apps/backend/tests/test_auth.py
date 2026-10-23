from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import jwt
import pytest
from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

from core.auth import (
    AuthUser,
    create_access_token,
    decode_access_token,
    require_user_or_api_key,
    verify_google_id_token,
)
from core.settings import settings
from routers.auth import router as auth_router


@pytest.fixture
def auth_settings(monkeypatch):
    monkeypatch.setattr(settings, "jwt_secret", "test-jwt-secret-that-is-at-least-32-bytes")
    monkeypatch.setattr(settings, "jwt_issuer", "recipe-assistant")
    monkeypatch.setattr(settings, "jwt_audience", "recipe-assistant-mobile")
    monkeypatch.setattr(settings, "jwt_ttl_days", 30)
    monkeypatch.setattr(settings, "google_client_id", "test-client-id.apps.googleusercontent.com")
    monkeypatch.setattr(settings, "allowed_emails", frozenset({"kasia@example.com"}))
    monkeypatch.setattr(settings, "api_key", "legacy-key")
    monkeypatch.setattr(settings, "auth_rate_limit", 100)
    monkeypatch.setattr(settings, "auth_rate_window", 60)


def _encode(payload, secret="test-jwt-secret-that-is-at-least-32-bytes"):
    return jwt.encode(payload, secret, algorithm="HS256")


def _valid_claims(**overrides):
    claims = {
        "email": "kasia@example.com",
        "email_verified": True,
        "aud": "test-client-id.apps.googleusercontent.com",
        "iss": "https://accounts.google.com",
    }
    claims.update(overrides)
    return claims


def test_create_and_decode_access_token(auth_settings):
    token, expires_in = create_access_token("kasia@example.com")

    user = decode_access_token(token)
    assert user.email == "kasia@example.com"
    assert user.method == "jwt"
    assert expires_in > 29 * 24 * 3600


def test_decode_rejects_expired_token(auth_settings):
    now = datetime.now(timezone.utc)
    token = _encode(
        {
            "sub": "kasia@example.com",
            "email": "kasia@example.com",
            "iat": int((now - timedelta(days=2)).timestamp()),
            "exp": int((now - timedelta(days=1)).timestamp()),
            "iss": "recipe-assistant",
            "aud": "recipe-assistant-mobile",
        }
    )

    with pytest.raises(HTTPException) as exc:
        decode_access_token(token)
    assert exc.value.status_code == 401


def test_decode_rejects_wrong_audience(auth_settings):
    token = _encode(
        {
            "sub": "kasia@example.com",
            "email": "kasia@example.com",
            "iat": int(datetime.now(timezone.utc).timestamp()),
            "exp": int((datetime.now(timezone.utc) + timedelta(hours=1)).timestamp()),
            "iss": "recipe-assistant",
            "aud": "some-other-app",
        }
    )

    with pytest.raises(HTTPException) as exc:
        decode_access_token(token)
    assert exc.value.status_code == 401


def test_decode_rejects_email_removed_from_allowlist(auth_settings, monkeypatch):
    token, _ = create_access_token("kasia@example.com")
    monkeypatch.setattr(settings, "allowed_emails", frozenset())

    with pytest.raises(HTTPException) as exc:
        decode_access_token(token)
    assert exc.value.status_code == 403


def test_google_token_verification_accepts_allowed_email(auth_settings):
    with patch(
        "core.auth.google_id_token.verify_oauth2_token",
        return_value=_valid_claims(),
    ):
        assert verify_google_id_token("dummy") == "kasia@example.com"


def test_google_token_verification_rejects_unverified_email(auth_settings):
    with patch(
        "core.auth.google_id_token.verify_oauth2_token",
        return_value=_valid_claims(email_verified=False),
    ):
        with pytest.raises(HTTPException) as exc:
            verify_google_id_token("dummy")
    assert exc.value.status_code == 401


def test_google_token_verification_rejects_unlisted_email(auth_settings):
    with patch(
        "core.auth.google_id_token.verify_oauth2_token",
        return_value=_valid_claims(email="other@example.com"),
    ):
        with pytest.raises(HTTPException) as exc:
            verify_google_id_token("dummy")
    assert exc.value.status_code == 403


def test_google_token_verification_rejects_invalid_token(auth_settings):
    with patch(
        "core.auth.google_id_token.verify_oauth2_token",
        side_effect=ValueError("bad token"),
    ):
        with pytest.raises(HTTPException) as exc:
            verify_google_id_token("dummy")
    assert exc.value.status_code == 401


def test_google_login_endpoint_returns_app_jwt(auth_settings):
    app = FastAPI()
    app.include_router(auth_router)
    client = TestClient(app)

    with patch(
        "routers.auth.verify_google_id_token",
        return_value="kasia@example.com",
    ):
        response = client.post("/auth/google", json={"id_token": "x" * 20})

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["email"] == "kasia@example.com"
    assert decode_access_token(body["access_token"]).email == "kasia@example.com"


def _protected_app():
    app = FastAPI()

    @app.get("/protected")
    def protected(user: AuthUser = Depends(require_user_or_api_key)):
        return {"email": user.email, "method": user.method}

    return TestClient(app)


def test_protected_route_requires_credentials(auth_settings):
    response = _protected_app().get("/protected")

    assert response.status_code == 401


def test_protected_route_accepts_app_jwt(auth_settings):
    token, _ = create_access_token("kasia@example.com")
    response = _protected_app().get(
        "/protected",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json() == {"email": "kasia@example.com", "method": "jwt"}


def test_protected_route_accepts_legacy_api_key(auth_settings):
    response = _protected_app().get(
        "/protected",
        headers={"X-Api-Key": "legacy-key"},
    )

    assert response.status_code == 200
    assert response.json() == {"email": None, "method": "api_key"}


def test_protected_route_rejects_wrong_legacy_key(auth_settings):
    response = _protected_app().get(
        "/protected",
        headers={"X-Api-Key": "wrong"},
    )

    assert response.status_code == 401
