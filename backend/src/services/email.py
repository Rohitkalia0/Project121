import smtplib
from email.message import EmailMessage
from src.core.config import settings

async def send_otp_email(email: str, otp: str) -> None:
    # For development, if MAIL_USERNAME is not set, skip sending
    if not settings.MAIL_USERNAME or settings.MAIL_USERNAME == "":
        print(f"DEV MODE: Would send OTP {otp} to {email}")
        return

    message = EmailMessage()
    message["Subject"] = "Your OTP Code"
    message["From"] = settings.MAIL_FROM
    message["To"] = email
    message.set_content(f"Your OTP is: {otp}. It expires in 10 minutes.")

    try:
        with smtplib.SMTP(settings.MAIL_SERVER, settings.MAIL_PORT, timeout=15) as smtp:
            smtp.ehlo()
            smtp.starttls()
            smtp.ehlo()
            smtp.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
            smtp.send_message(message)
    except Exception as exc:
        raise RuntimeError(f"Failed to send OTP email: {exc}") from exc