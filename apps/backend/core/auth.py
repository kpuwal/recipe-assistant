import secrets

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from core.settings import settings

API_KEY_HEADER = "X-Api-Key"

_api_key_header = APIKeyHeader(
    name=API_KEY_HEADER,
    auto_error=False,
    description="Legacy shared key, temporarily supported during migration.",
)
_bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthUser:
    email: str | None
    method: str


def is_allowed_email(email: str) -> bool:
    return bool(email) and email.strip().lower() in settings.allowed_emails


def verify_google_id_token(token: str) -> str:
    if not settings.google_client_id:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server is missing GOOGLE_CLIENT_ID",
        )

    try:
        claims = google_id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            settings.google_client_id,
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    email = str(claims.get("email", "")).strip().lower()
    email_verified = claims.get("email_verified")

    if email_verified is not True and str(email_verified).lower() != "true":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google email is not verified",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not is_allowed_email(email):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This Google account is not allowed",
        )

    return email


def create_access_token(email: str) -> tuple[str, int]:
    if not settings.jwt_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server is missing JWT_SECRET",
        )

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=settings.jwt_ttl_days)
    payload = {
        "sub": email,
        "email": email,
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
    }
    token = jwt.encode(payload, settings.jwt_secret, algorithm="HS256")
    return token, max(0, int((expires_at - now).total_seconds()))


def decode_access_token(token: str) -> AuthUser:
    if not settings.jwt_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server is missing JWT_SECRET",
        )

    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=["HS256"],
            audience=settings.jwt_audience,
            issuer=settings.jwt_issuer,
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    email = str(payload.get("email") or payload.get("sub") or "").strip().lower()
    if not is_allowed_email(email):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is no longer allowed",
        )

    return AuthUser(email=email, method="jwt")


def _set_request_user(request: Request, user: AuthUser) -> AuthUser:
    request.state.auth_user = user
    request.state.user_email = user.email
    request.state.auth_method = user.method
    return user


def require_user_or_api_key(
    request: Request,
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(_bearer),
    ],
    provided_key: Annotated[str | None, Depends(_api_key_header)],
) -> AuthUser:
    if credentials and credentials.scheme.lower() == "bearer":
        user = decode_access_token(credentials.credentials)
        return _set_request_user(request, user)

    if settings.api_key and provided_key:
        if secrets.compare_digest(
            provided_key.encode("utf-8"),
            settings.api_key.encode("utf-8"),
        ):
            user = AuthUser(email=None, method="api_key")
            return _set_request_user(request, user)

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sign in required",
        headers={"WWW-Authenticate": "Bearer"},
    )


require_user = require_user_or_api_key
