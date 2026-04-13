from sqlalchemy import select
from sqlalchemy.orm import Session

from src.exceptions import DomainException
from src.schemas.otp import SendOTPRequest, VerifyOTPRequest
from src.schemas.api_response import SuccessResponse
from src.services.otp import save_otp, verify_and_delete_otp, mark_user_verified
from src.services.email import send_otp_email
from src.models.user import User


async def send_otp(payload: SendOTPRequest, db: Session):
    # Validate that user exists and is unverified
    stmt = select(User).where(User.email == payload.email)
    user = db.scalar(stmt)
    if not user:
        raise DomainException(
            status_code=404,
            message="User not found."
        )
    if user.is_verified:
        raise DomainException(
            status_code=400,
            message="Email is already verified."
        )

    otp = save_otp(payload.email, db)

    try:
        await send_otp_email(payload.email, otp)  # ✅ Gmail send
    except Exception:
        raise DomainException(
            status_code=500,
            message="Failed to send OTP email. Please try again later."
        )

    return SuccessResponse(message="OTP sent successfully")


def verify_otp(payload: VerifyOTPRequest, db: Session):
    verify_and_delete_otp(payload.email, payload.otp, db)
    mark_user_verified(payload.email, db)

    return SuccessResponse(message="OTP verified successfully")