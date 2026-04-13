"""
src/controllers/forgot_password.py
"""
from sqlalchemy.orm import Session

from src.schemas.api_response import SuccessResponse
from src.schemas.forgot_password import (
    ForgotPasswordResetRequest,
    ForgotPasswordSendOTPRequest,
    ForgotPasswordVerifyOTPRequest,
    ForgotPasswordVerifyResponse,
)
import src.services.forgot_password as service


def send_otp(payload: ForgotPasswordSendOTPRequest, db: Session) -> SuccessResponse:
    return service.send_otp(payload, db)


def verify_otp(
    payload: ForgotPasswordVerifyOTPRequest, db: Session
) -> SuccessResponse[ForgotPasswordVerifyResponse]:
    return service.verify_otp(payload, db)


def reset_password(payload: ForgotPasswordResetRequest, db: Session) -> SuccessResponse:
    return service.reset_password(payload, db)