from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

import src.controllers.otp as controller
from src.dependencies.database import get_db
from src.schemas.api_response import SuccessResponse
from src.schemas.otp import SendOTPRequest, VerifyOTPRequest

router = APIRouter(prefix="/otp", tags=["OTP"])


@router.post("/send", response_model=SuccessResponse)
async def send_otp(payload: SendOTPRequest, db: Session = Depends(get_db)):
    return await controller.send_otp(payload, db)


@router.post("/verify", response_model=SuccessResponse)
def verify_otp(payload: VerifyOTPRequest, db: Session = Depends(get_db)):
    return controller.verify_otp(payload, db)