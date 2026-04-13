from pydantic import EmailStr
from src.schemas.base import BaseSchema


class SendOTPRequest(BaseSchema):
    email: EmailStr


class VerifyOTPRequest(BaseSchema):
    email: EmailStr
    otp: str