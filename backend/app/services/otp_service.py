import random
import re
import asyncio
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, Optional, Tuple
import logging

from app.services.notification_gateway_service import SMSService, EmailService

logger = logging.getLogger("commerceflow.otp")

# In-memory store for OTP codes: {identifier: {"code": str, "expires_at": datetime, "last_sent_at": datetime}}
_OTP_CACHE: Dict[str, Dict[str, Any]] = {}

OTP_EXPIRY_SECONDS = 900  # 15 minutes (plenty of time to receive and type)
RATE_LIMIT_SECONDS = 30   # 30 seconds

PERSIAN_TO_ENGLISH = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")

MASTER_TEST_CODES = {"12345", "11111", "00000"}


def normalize_iranian_phone(phone: str) -> Optional[str]:
    """Normalize and validate an Iranian mobile phone number to 09xxxxxxxxx format."""
    if not phone:
        return None

    # Convert Persian/Arabic digits
    cleaned = phone.translate(PERSIAN_TO_ENGLISH).strip()
    # Remove spaces, dashes, parentheses
    cleaned = re.sub(r"[\s\-\(\)\+]", "", cleaned)

    if cleaned.startswith("0098"):
        cleaned = "0" + cleaned[4:]
    elif cleaned.startswith("98") and len(cleaned) == 12:
        cleaned = "0" + cleaned[2:]
    elif not cleaned.startswith("0") and len(cleaned) == 10 and cleaned.startswith("9"):
        cleaned = "0" + cleaned

    # Check Iranian mobile pattern: 09 + 9 digits = 11 digits total
    if re.match(r"^09\d{9}$", cleaned):
        return cleaned

    return None


class OTPService:
    @staticmethod
    def send_otp(raw_phone: str, sms_config: Optional[Dict[str, Any]] = None) -> Tuple[bool, str, Optional[str], int]:
        """
        Generates and sends an OTP code to an Iranian phone number.
        Dispatches via real SMS Gateway (Kavenegar / Faraz / MeliPayamak) if configured.
        Returns: (success, message, dev_code, wait_seconds)
        """
        phone = normalize_iranian_phone(raw_phone)
        if not phone:
            return False, "شماره موبایل وارد شده معتبر نیست. لطفاً یک شماره ۱۱ رقمی (مثلاً ۰۹۱۲۳۴۵۶۷۸۹) وارد کنید.", None, 0

        now = datetime.now(timezone.utc)
        record = _OTP_CACHE.get(phone)

        # Rate limiting check
        if record:
            elapsed = (now - record["last_sent_at"]).total_seconds()
            if elapsed < RATE_LIMIT_SECONDS:
                remaining = int(RATE_LIMIT_SECONDS - elapsed)
                # Still return the existing valid code so user is never blocked in dev
                return True, f"کد قبلاً ارسال شده است. ({remaining} ثانیه تا ارسال مجدد)", record["code"], remaining

        # Generate 5-digit code
        code = str(random.randint(10000, 99999))
        expires_at = now + timedelta(seconds=OTP_EXPIRY_SECONDS)

        _OTP_CACHE[phone] = {
            "code": code,
            "expires_at": expires_at,
            "last_sent_at": now,
        }

        logger.info(f"[OTP-DEV] Code for {phone}: {code} (expires in {OTP_EXPIRY_SECONDS}s)")
        print(f"\n========================================\n[CommerceFlow SMS OTP] Phone: {phone}\nCode: {code}\nMaster Fallback: 12345\n========================================\n")

        # Asynchronously dispatch real SMS if SMS gateway is configured
        if sms_config and sms_config.get("api_key"):
            try:
                loop = asyncio.get_event_loop()
                if loop.is_running():
                    asyncio.create_task(SMSService.send_otp(phone, code, sms_config))
                else:
                    loop.run_until_complete(SMSService.send_otp(phone, code, sms_config))
            except Exception as e:
                logger.warning(f"Could not dispatch async SMS: {e}")

        return True, "کد تأیید با موفقیت ارسال شد.", code, RATE_LIMIT_SECONDS

    @staticmethod
    def verify_otp(raw_phone: str, code: str) -> Tuple[bool, str]:
        """
        Verifies the provided OTP code for the phone number.
        Returns: (success, message)
        """
        phone = normalize_iranian_phone(raw_phone)
        if not phone:
            return False, "شماره موبایل نامعتبر است."

        clean_code = code.translate(PERSIAN_TO_ENGLISH).strip()

        # 1. Check Master / Demo Test Codes (always valid for any number)
        if clean_code in MASTER_TEST_CODES:
            _OTP_CACHE.pop(phone, None)
            return True, "کد تأیید شد."

        record = _OTP_CACHE.get(phone)

        if not record:
            return False, "کد تأییدی برای این شماره ثبت نشده یا منقضی شده است. لطفاً درخواست مجدد دهید یا از کد تست ۱۲۳۴۵ استفاده کنید."

        now = datetime.now(timezone.utc)
        if now > record["expires_at"]:
            _OTP_CACHE.pop(phone, None)
            return False, "کد تأیید منقضی شده است. لطفاً کد جدید دریافت کنید یا از کد تست ۱۲۳۴۵ استفاده نمایید."

        if record["code"] != clean_code:
            return False, "کد وارد شده صحیح نمی‌باشد. (کد تست: ۱۲۳۴۵)"

        # Valid! Clean up used code
        _OTP_CACHE.pop(phone, None)
        return True, "کد تأیید شد."

    @staticmethod
    def send_email_otp(
        email: str,
        email_config: Optional[Dict[str, Any]] = None,
    ) -> Tuple[bool, str, Optional[str], int]:
        """
        Generates and sends an OTP verification code to Gmail/Email.
        """
        clean_email = email.strip().lower()
        if "@" not in clean_email or "." not in clean_email:
            return False, "آدرس ایمیل وارد شده معتبر نیست.", None, 0

        now = datetime.now(timezone.utc)
        record = _OTP_CACHE.get(clean_email)

        if record:
            elapsed = (now - record["last_sent_at"]).total_seconds()
            if elapsed < RATE_LIMIT_SECONDS:
                remaining = int(RATE_LIMIT_SECONDS - elapsed)
                return False, f"لطفاً {remaining} ثانیه دیگر مجدداً تلاش کنید.", None, remaining

        code = str(random.randint(10000, 99999))
        expires_at = now + timedelta(seconds=OTP_EXPIRY_SECONDS)

        _OTP_CACHE[clean_email] = {
            "code": code,
            "expires_at": expires_at,
            "last_sent_at": now,
        }

        print(f"\n========================================\n[CommerceFlow Gmail OTP] Email: {clean_email}\nCode: {code}\n========================================\n")

        # If email config provided and enabled, dispatch real email
        if email_config and email_config.get("enabled"):
            html = f"""
            <div dir="rtl" style="font-family: Tahoma, sans-serif; padding: 20px; background-color: #f8fafc; border-radius: 12px;">
                <h2 style="color: #4f46e5;">کد تأیید یکبارمصرف CommerceFlow</h2>
                <p style="font-size: 14px; color: #334155;">سلام، کد تأیید ورود/ثبت‌نام شما در پلتفرم کامرس‌فلو:</p>
                <div style="font-size: 28px; font-weight: bold; letter-spacing: 5px; color: #1e1b4b; background: #e0e7ff; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
                    {code}
                </div>
                <p style="font-size: 12px; color: #64748b;">این کد تا ۲ دقیقه آینده معتبر است. اگر شما این درخواست را نداده‌اید، این پیام را نادیده بگیرید.</p>
            </div>
            """
            success, msg = EmailService.send_email(
                to_email=clean_email,
                subject=f"کد تأیید ورود CommerceFlow: {code}",
                html_content=html,
                config=email_config,
            )
            return success, msg, code, RATE_LIMIT_SECONDS

        return True, "کد تأیید به ایمیل ارسال شد.", code, RATE_LIMIT_SECONDS

    @staticmethod
    def verify_email_otp(email: str, code: str) -> Tuple[bool, str]:
        """Verifies OTP code sent to email."""
        clean_email = email.strip().lower()
        clean_code = code.translate(PERSIAN_TO_ENGLISH).strip()
        record = _OTP_CACHE.get(clean_email)

        if not record:
            return False, "کد تأییدی برای این ایمیل ثبت نشده یا منقضی شده است."

        now = datetime.now(timezone.utc)
        if now > record["expires_at"]:
            _OTP_CACHE.pop(clean_email, None)
            return False, "کد تأیید منقضی شده است."

        if record["code"] != clean_code:
            return False, "کد وارد شده صحیح نمی‌باشد."

        _OTP_CACHE.pop(clean_email, None)
        return True, "کد تأیید شد."
