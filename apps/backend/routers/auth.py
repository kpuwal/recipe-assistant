from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field

from core.auth import create_access_token, verify_google_id_token
from core.rate_limit import rate_limit
from core.settings import settings
from utils.logger import logger

router = APIRouter(prefix="/auth", tags=["auth"])


class GoogleLoginRequest(BaseModel):
    id_token: str = Field(min_length=16, max_length=20000)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",", 1)[0].strip()
    return request.client.host if request.client else "unknown"


@router.post(
    "/google",
    dependencies=[
        Depends(
            rate_limit(
                "auth",
                settings.auth_rate_limit,
                settings.auth_rate_window,
                key_func=_client_ip,
            )
        )
    ],
)
def google_login(payload: GoogleLoginRequest):
    email = verify_google_id_token(payload.id_token)
    token, expires_in = create_access_token(email)
    logger.info("Google login succeeded")
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": expires_in,
        "email": email,
    }
