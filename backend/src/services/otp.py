import random
import string
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from src.exceptions import DomainException
from src.models.otp import OTP
from src.models.user import User


def generate_otp(length: int = 6) -> str:
    return ''.join(random.choices(string.digits, k=length))


def save_otp(email: str, db: Session) -> str:
    otp_code = generate_otp()

    existing = db.query(OTP).filter(OTP.email == email).first()
    if existing:
        existing.otp_code = otp_code
        existing.expires_at = OTP.get_expiry()
    else:
        db.add(OTP(
            email=email,
            otp_code=otp_code,
            expires_at=OTP.get_expiry()
        ))

    db.flush()
    return otp_code


def verify_and_delete_otp(email: str, otp: str, db: Session) -> None:
    record = db.query(OTP).filter(OTP.email == email).first()

    if not record:
        raise DomainException(400, "OTP not found.")

    if datetime.now(timezone.utc) > record.expires_at:
        db.delete(record)
        db.flush()
        raise DomainException(400, "OTP expired.")

    if record.otp_code != otp:
        raise DomainException(400, "Invalid OTP.")

    db.delete(record)
    db.flush()


def mark_user_verified(email: str, db: Session) -> None:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise DomainException(404, "User not found.")

    user.is_verified = True
    db.flush()