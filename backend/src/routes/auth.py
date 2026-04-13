"""
src/routes/auth.py
"""
from http import HTTPStatus

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

import src.controllers.auth as auth_ctrl
import src.controllers.forgot_password as fp_ctrl
from src.dependencies.database import get_db
from src.schemas.api_response import SuccessResponse
from src.schemas.auth import LoginRequest, SignupRequest
from src.schemas.forgot_password import (
    ForgotPasswordResetRequest,
    ForgotPasswordSendOTPRequest,
    ForgotPasswordVerifyOTPRequest,
    ForgotPasswordVerifyResponse,
)
from src.schemas.user import UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])


# ─── Core auth ────────────────────────────────────────────────────────────────

@router.post("/signup", status_code=HTTPStatus.CREATED, response_model=SuccessResponse[UserResponse])
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    return auth_ctrl.signup(payload, db)


@router.post("/login", status_code=HTTPStatus.OK, response_model=SuccessResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db), response: Response = None):
    return auth_ctrl.login(payload, db, response)


@router.post("/logout", status_code=HTTPStatus.OK, response_model=SuccessResponse)
def logout(request: Request, db: Session = Depends(get_db), response: Response = None):
    return auth_ctrl.logout(request, db, response)


@router.post("/refresh", status_code=HTTPStatus.OK, response_model=SuccessResponse)
def refresh(request: Request, db: Session = Depends(get_db), response: Response = None):
    return auth_ctrl.refresh(request, db, response)


# ─── Forgot password ──────────────────────────────────────────────────────────

@router.post(
    "/forgot-password/send-otp",
    status_code=HTTPStatus.OK,
    response_model=SuccessResponse,
)
def forgot_send_otp(payload: ForgotPasswordSendOTPRequest, db: Session = Depends(get_db)):
    """Step 1 — send OTP to the registered email."""
    return fp_ctrl.send_otp(payload, db)


@router.post(
    "/forgot-password/verify",
    status_code=HTTPStatus.OK,
    response_model=SuccessResponse[ForgotPasswordVerifyResponse],
)
def forgot_verify_otp(payload: ForgotPasswordVerifyOTPRequest, db: Session = Depends(get_db)):
    """Step 2 — verify OTP; returns a short-lived reset_token."""
    return fp_ctrl.verify_otp(payload, db)


@router.post(
    "/forgot-password/reset",
    status_code=HTTPStatus.OK,
    response_model=SuccessResponse,
)
def forgot_reset(payload: ForgotPasswordResetRequest, db: Session = Depends(get_db)):
    """Step 3 — set a new password using the reset_token."""
    return fp_ctrl.reset_password(payload, db)