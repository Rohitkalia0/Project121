"""
src/services/auth.py
"""
import datetime
from http import HTTPStatus
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from src.exceptions import DomainException
from src.models.refresh_token import RefreshToken
from src.models.user import User
from src.schemas.auth import LoginRequest, RefreshTokenRequest, SignupRequest
from src.schemas.user import UserResponse
from src.utils.hashing import hash_password, verify_password
from src.utils.jwt_handler import JWTToken, create_token, decode_token


def signup(payload: SignupRequest, db: Session) -> UserResponse:
    stmt = select(User).where(User.email == payload.email)
    existing = db.scalar(stmt)

    if existing is not None:
        # If account exists but is NOT verified yet, allow re-signup by
        # returning the existing user so the caller can resend the OTP.
        # This handles the case where the user refreshed mid-verification.
        if not existing.is_verified:
            return UserResponse.model_validate(existing)

        # Fully verified account — reject
        raise DomainException(
            status_code=HTTPStatus.CONFLICT,
            message="An account with this email already exists.",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.flush()
    db.refresh(user)
    return UserResponse.model_validate(user)


def login(payload: LoginRequest, db: Session) -> dict:
    stmt = select(User).where(User.email == payload.email)
    user = db.scalar(stmt)

    # Generic message — prevents user enumeration
    if user is None or not verify_password(payload.password, user.password_hash):
        raise DomainException(
            status_code=HTTPStatus.UNAUTHORIZED,
            message="Invalid email or password.",
        )

    # Hard block for unverified accounts.
    # The frontend detects the exact message "EMAIL_NOT_VERIFIED" to show
    # the verification banner instead of a generic error.
    if not user.is_verified:
        raise DomainException(
            status_code=HTTPStatus.FORBIDDEN,
            message="EMAIL_NOT_VERIFIED",
        )

    _, access_token = create_token(user.id, JWTToken.ACCESS_TOKEN)
    refresh_payload, refresh_token = create_token(user.id, JWTToken.REFRESH_TOKEN)

    db.add(RefreshToken(
        user_id=user.id,
        token=refresh_token,
        issued_at=refresh_payload.iat,
        expires_at=refresh_payload.exp,
    ))
    db.flush()

    return {"access_token": access_token, "refresh_token": refresh_token}


def logout(payload: RefreshTokenRequest, db: Session) -> UserResponse:
    stmt = select(RefreshToken).where(
        RefreshToken.token == payload.refresh_token,
        RefreshToken.expires_at > datetime.datetime.now(datetime.timezone.utc),
    )
    token_row = db.scalar(stmt)
    if token_row is None:
        raise DomainException(
            status_code=HTTPStatus.NOT_FOUND,
            message="Refresh token not found or expired.",
        )

    decoded = decode_token(payload.refresh_token)
    if decoded is None or decoded.token_type != JWTToken.REFRESH_TOKEN:
        raise DomainException(
            status_code=HTTPStatus.UNAUTHORIZED,
            message="Invalid refresh token.",
        )

    user = db.scalar(select(User).where(User.id == token_row.user_id))

    # Invalidate all refresh tokens for this user (full logout)
    for row in db.scalars(
        select(RefreshToken).where(RefreshToken.user_id == token_row.user_id)
    ).all():
        db.delete(row)

    return UserResponse.model_validate(user)


def refresh(payload: RefreshTokenRequest, db: Session) -> dict:
    user_id = logout(payload, db).id

    _, access_token = create_token(user_id, JWTToken.ACCESS_TOKEN)
    refresh_payload, refresh_token = create_token(user_id, JWTToken.REFRESH_TOKEN)

    db.add(RefreshToken(
        user_id=user_id,
        token=refresh_token,
        issued_at=refresh_payload.iat,
        expires_at=refresh_payload.exp,
    ))
    db.flush()

    return {"access_token": access_token, "refresh_token": refresh_token}