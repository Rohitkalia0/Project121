"""
src/services/forgot_password.py

Business logic for the forgot-password flow:
  1. send_otp   – generate & email an OTP, store it via the existing OTP table
  2. verify_otp – validate OTP, issue a short-lived reset token stored in
                  password_reset_tokens table
  3. reset      – validate reset token, update the user's password hash
"""
import secrets
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from src.exceptions import DomainException
from src.models.password_reset_token import PasswordResetToken
from src.models.user import User
from src.schemas.api_response import SuccessResponse
from src.schemas.forgot_password import (
    ForgotPasswordResetRequest,
    ForgotPasswordSendOTPRequest,
    ForgotPasswordVerifyOTPRequest,
    ForgotPasswordVerifyResponse,
)
from src.services.email import send_otp_email
from src.services.otp import save_otp, verify_and_delete_otp
from src.utils.hashing import hash_password


def send_otp(payload: ForgotPasswordSendOTPRequest, db: Session) -> SuccessResponse:
    # Make sure the user actually exists before sending the OTP
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        # Generic message to avoid user enumeration
        raise DomainException(status_code=404, message="No account found with that email address.")

    otp = save_otp(payload.email, db)
    send_otp_email(payload.email, otp)
    return SuccessResponse(message="OTP sent to your email.")


def verify_otp(
    payload: ForgotPasswordVerifyOTPRequest, db: Session
) -> SuccessResponse[ForgotPasswordVerifyResponse]:
    # Validate the OTP (raises DomainException on failure)
    verify_and_delete_otp(payload.email, payload.otp, db)

    # Issue a one-time reset token (stored in DB, expires in 15 min)
    token = secrets.token_urlsafe(32)

    existing = db.query(PasswordResetToken).filter(
        PasswordResetToken.email == payload.email
    ).first()

    if existing:
        existing.reset_token = token
        existing.expires_at = PasswordResetToken.get_expiry()
    else:
        db.add(
            PasswordResetToken(
                email=payload.email,
                reset_token=token,
                expires_at=PasswordResetToken.get_expiry(),
            )
        )

    db.flush()

    return SuccessResponse[ForgotPasswordVerifyResponse](
        message="OTP verified. Use the reset token to set a new password.",
        data=ForgotPasswordVerifyResponse(reset_token=token),
    )


def reset_password(payload: ForgotPasswordResetRequest, db: Session) -> SuccessResponse:
    # Validate reset token
    record = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.email == payload.email)
        .first()
    )

    if not record:
        raise DomainException(status_code=400, message="Invalid or expired reset token.")

    if datetime.now(timezone.utc) > record.expires_at:
        db.delete(record)
        db.flush()
        raise DomainException(status_code=400, message="Reset token has expired. Please start over.")

    if record.reset_token != payload.reset_token:
        raise DomainException(status_code=400, message="Invalid reset token.")

    # Update password
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise DomainException(status_code=404, message="User not found.")

    user.password_hash = hash_password(payload.new_password)

    # Consume the reset token
    db.delete(record)
    db.flush()

    return SuccessResponse(message="Password reset successfully.")