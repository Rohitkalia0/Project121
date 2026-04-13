"""
src/schemas/forgot_password.py
"""
import re
from pydantic import EmailStr, field_validator
from src.schemas.base import BaseSchema

PASSWORD_REGEX = re.compile(
    r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$"
)


class ForgotPasswordSendOTPRequest(BaseSchema):
    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def normalize(cls, v: str) -> str:
        return v.lower()


class ForgotPasswordVerifyOTPRequest(BaseSchema):
    email: EmailStr
    otp: str

    @field_validator("email", mode="before")
    @classmethod
    def normalize(cls, v: str) -> str:
        return v.lower()


class ForgotPasswordResetRequest(BaseSchema):
    email: EmailStr
    reset_token: str
    new_password: str

    @field_validator("email", mode="before")
    @classmethod
    def normalize(cls, v: str) -> str:
        return v.lower()

    @field_validator("new_password")
    @classmethod
    def strength(cls, v: str) -> str:
        if not PASSWORD_REGEX.match(v):
            raise ValueError(
                "Password must contain uppercase, lowercase, digit, "
                "special character and be 8+ chars"
            )
        return v


class ForgotPasswordVerifyResponse(BaseSchema):
    reset_token: str