"""
src/models/password_reset_token.py
"""
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import DateTime, String
from src.models.base import Base


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    email: Mapped[str] = mapped_column(String, primary_key=True, index=True)

    reset_token: Mapped[str] = mapped_column(String, nullable=False)

    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    @staticmethod
    def get_expiry() -> datetime:
        return datetime.now(timezone.utc) + timedelta(minutes=15)