from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import DateTime, String
from src.models.base import Base


class OTP(Base):
    __tablename__ = "otps"

    email: Mapped[str] = mapped_column(
        String,
        primary_key=True,
        index=True
    )

    otp_code: Mapped[str] = mapped_column(
        String,
        nullable=False
    )

    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False
    )

    @staticmethod
    def get_expiry() -> datetime:
        return datetime.now(timezone.utc) + timedelta(minutes=10)