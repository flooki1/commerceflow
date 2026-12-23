import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, Any, Optional, Tuple
import httpx

logger = logging.getLogger("commerceflow.gateways")


class SMSService:
    @staticmethod
    async def send_otp(phone: str, code: str, config: Optional[Dict[str, Any]] = None) -> Tuple[bool, str]:
        """
        Sends an OTP code via configured SMS provider:
        - Kavenegar (کاوه‌نگار)
        - IPPanel / FarazSMS (فراز اس‌ام‌اس)
        - MeliPayamak (ملی‌پیامک)
        - Dev Console (شبیه‌ساز تستی)
        """
        cfg = config or {}
        provider = cfg.get("provider", "dev_console")
        api_key = cfg.get("api_key", "").strip()

        # Fallback to dev console if not configured or explicitly set to dev_console
        if provider == "dev_console" or not api_key:
            logger.info(f"[SMS-DEV] OTP to {phone}: {code}")
            return True, "پیامک در حالت شبیه‌ساز (کنسول توسعه) ارسال شد."

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                # 1. Kavenegar
                if provider == "kavenegar":
                    pattern = cfg.get("pattern", "commerceflow-otp")
                    url = f"https://api.kavenegar.com/v1/{api_key}/verify/lookup.json"
                    params = {
                        "receptor": phone,
                        "token": code,
                        "template": pattern,
                    }
                    res = await client.get(url, params=params)
                    data = res.json()
                    return_status = data.get("return", {}).get("status")
                    if return_status == 200:
                        return True, "پیامک با موفقیت از طریق کاوه‌نگار ارسال شد."
                    else:
                        err_msg = data.get("return", {}).get("message", "خطا در ارسال کاوه‌نگار")
                        logger.error(f"Kavenegar error: {err_msg}")
                        return False, f"کاوه‌نگار: {err_msg}"

                # 2. IPPanel / FarazSMS
                elif provider in ("ippanel", "farazsms"):
                    pattern = cfg.get("pattern", "")
                    sender = cfg.get("sender_number", "+983000505")
                    url = "https://ippanel.com/api/select"
                    payload = {
                        "op": "pattern",
                        "user": cfg.get("username", ""),
                        "pass": cfg.get("password", ""),
                        "fromNum": sender,
                        "toNum": phone,
                        "patternCode": pattern,
                        "inputData": [{"code": code}],
                    }
                    res = await client.post(url, json=payload)
                    if res.status_code == 200:
                        return True, "پیامک با موفقیت از طریق فراز اس‌ام‌اس ارسال شد."
                    return False, f"فراز اس‌ام‌اس پاسخ نامعتبر داد: {res.text}"

                # 3. MeliPayamak
                elif provider == "melipayamak":
                    url = f"https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber"
                    payload = {
                        "username": cfg.get("username", ""),
                        "password": cfg.get("password", ""),
                        "text": [code],
                        "to": phone,
                        "bodyId": int(cfg.get("pattern", 0) or 0),
                    }
                    res = await client.post(url, json=payload)
                    if res.status_code == 200:
                        return True, "پیامک با موفقیت از طریق ملی‌پیامک ارسال شد."
                    return False, f"ملی‌پیامک: {res.text}"

        except Exception as ex:
            logger.exception(f"SMS dispatch failed: {ex}")
            return False, f"خطا در برقراری ارتباط با سامانه پیامکی: {str(ex)}"

        return False, "ارائه‌دهنده پیامک ناشناخته است."

    @staticmethod
    async def send_direct_sms(phone: str, message: str, config: Optional[Dict[str, Any]] = None) -> Tuple[bool, str]:
        """
        Sends standard plain-text SMS through provider or dev fallback.
        """
        cfg = config or {}
        provider = cfg.get("provider", "dev_console")
        api_key = cfg.get("api_key", "").strip()

        if provider == "dev_console" or not api_key:
            logger.info(f"[SMS-DEV] Message to {phone}: {message}")
            return True, "پیامک در کنسول ثبت شد (حالت شبیه‌ساز)."

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                if provider == "kavenegar":
                    sender = cfg.get("sender_number", "").strip()
                    url = f"https://api.kavenegar.com/v1/{api_key}/sms/send.json"
                    params = {"receptor": phone, "message": message}
                    if sender:
                        params["sender"] = sender
                    res = await client.get(url, params=params)
                    data = res.json()
                    if data.get("return", {}).get("status") == 200:
                        return True, "پیامک با موفقیت از طریق کاوه‌نگار ارسال شد."
                    return False, data.get("return", {}).get("message", "خطا در کاوه‌نگار")

                elif provider in ("ippanel", "farazsms"):
                    sender = cfg.get("sender_number", "+983000505")
                    url = "https://ippanel.com/api/select"
                    payload = {
                        "op": "send",
                        "user": cfg.get("username", ""),
                        "pass": cfg.get("password", ""),
                        "fromNum": sender,
                        "toNum": [phone],
                        "message": message,
                    }
                    res = await client.post(url, json=payload)
                    if res.status_code == 200:
                        return True, "پیامک با موفقیت از فراز اس‌ام‌اس ارسال شد."
                    return False, f"فراز اس‌ام‌اس: {res.text}"

                elif provider == "melipayamak":
                    url = "https://rest.payamak-panel.com/api/SendSMS/SendSMS"
                    payload = {
                        "username": cfg.get("username", ""),
                        "password": cfg.get("password", ""),
                        "to": phone,
                        "from": cfg.get("sender_number", ""),
                        "text": message,
                        "isflash": False,
                    }
                    res = await client.post(url, json=payload)
                    if res.status_code == 200:
                        return True, "پیامک با موفقیت از ملی‌پیامک ارسال شد."
                    return False, f"ملی‌پیامک: {res.text}"

        except Exception as ex:
            logger.exception(f"Direct SMS send failed: {ex}")
            return False, f"خطا در ارسال پیامک: {str(ex)}"

        return False, "ارائه‌دهنده پیامک معتبر نیست."

    @staticmethod
    async def send_tracking_sms(
        phone: str,
        customer_name: str,
        order_number: str,
        tracking_code: str,
        carrier: str = "پست پیشتاز",
        config: Optional[Dict[str, Any]] = None,
    ) -> Tuple[bool, str]:
        """
        Sends postal tracking notification.
        Uses verified pattern/service lines if configured, otherwise standard SMS.
        """
        cfg = config or {}
        pattern = cfg.get("tracking_pattern", "").strip() or cfg.get("pattern", "").strip()
        provider = cfg.get("provider", "dev_console")
        api_key = cfg.get("api_key", "").strip()

        # If pattern is available for Kavenegar lookup
        if provider == "kavenegar" and api_key and pattern:
            try:
                clean_name = customer_name.replace(" ", "_")[:20] if customer_name else "مشتری"
                async with httpx.AsyncClient(timeout=10.0) as client:
                    url = f"https://api.kavenegar.com/v1/{api_key}/verify/lookup.json"
                    params = {
                        "receptor": phone,
                        "token": clean_name,
                        "token2": order_number,
                        "token3": tracking_code,
                        "template": pattern,
                    }
                    res = await client.get(url, params=params)
                    data = res.json()
                    if data.get("return", {}).get("status") == 200:
                        return True, "پیامک رهگیری پستی (کاوه‌نگار خدماتی) با موفقیت ارسال شد."
            except Exception as e:
                logger.warning(f"Kavenegar pattern tracking failed, falling back to direct SMS: {e}")

        # Fallback to direct text SMS
        msg = (
            f"سلام {customer_name or 'عزیز'}،\n"
            f"سفارش شما ({order_number}) تحویل {carrier} گردید.\n"
            f"کد رهگیری پستی: {tracking_code}\n"
            f"سامانه رهگیری: tracking.post.ir"
        )
        return await SMSService.send_direct_sms(phone, msg, config)

    @staticmethod
    async def send_abandoned_cart_sms(
        phone: str,
        customer_name: str,
        total_formatted: str,
        discount_code: str = "SAVE10",
        discount_percent: int = 10,
        store_name: str = "فروشگاه ما",
        config: Optional[Dict[str, Any]] = None,
    ) -> Tuple[bool, str]:
        """
        Sends abandoned cart reminder SMS with discount code.
        """
        msg = (
            f"سلام {customer_name or 'عزیز'} 🌸\n"
            f"سبد خرید شما در {store_name} به مبلغ {total_formatted} تومان در انتظار تکمیل است.\n"
            f"🎁 برای تکمیل خرید با {discount_percent}٪ تخفیف، از کد {discount_code} استفاده فرمایید."
        )
        return await SMSService.send_direct_sms(phone, msg, config)


class EmailService:
    @staticmethod
    def send_email(
        to_email: str,
        subject: str,
        html_content: str,
        config: Optional[Dict[str, Any]] = None,
    ) -> Tuple[bool, str]:
        """
        Sends an email using standard SMTP / Gmail App Password.
        """
        cfg = config or {}
        if not cfg.get("enabled", False):
            logger.info(f"[EMAIL-DEV] Simulated Email to {to_email}: {subject}")
            return True, "ارسال ایمیل در حالت شبیه‌ساز (تستی) ثبت شد."

        smtp_host = cfg.get("smtp_host", "smtp.gmail.com")
        smtp_port = int(cfg.get("smtp_port", 587))
        smtp_user = cfg.get("smtp_user", "").strip()
        smtp_pass = cfg.get("smtp_password", "").strip()
        sender_name = cfg.get("sender_name", "CommerceFlow")

        if not smtp_user or not smtp_pass:
            return False, "اطلاعات جیمیل یا سرور SMTP (نام کاربری یا رمز عبور) ناقص است."

        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{sender_name} <{smtp_user}>"
            msg["To"] = to_email

            part = MIMEText(html_content, "html", "utf-8")
            msg.attach(part)

            if smtp_port == 465:
                server = smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=10)
            else:
                server = smtplib.SMTP(smtp_host, smtp_port, timeout=10)
                server.starttls()

            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, [to_email], msg.as_string())
            server.quit()

            logger.info(f"Email successfully sent to {to_email}")
            return True, f"ایمیل با موفقیت به {to_email} ارسال شد."

        except Exception as ex:
            logger.exception(f"Failed to send email to {to_email}: {ex}")
            return False, f"خطا در ارسال ایمیل: {str(ex)}"


class PaymentGatewayService:
    @staticmethod
    async def request_payment(
        amount_tomans: int,
        description: str,
        callback_url: str,
        mobile: Optional[str] = None,
        email: Optional[str] = None,
        config: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Creates a payment session with Iranian gateways:
        - ZarinPal (زرین‌پال REST v4)
        - Zibal (زیبال)
        - Mock / Sandbox Gateway
        """
        cfg = config or {}
        gateway = cfg.get("provider", "zarinpal")
        is_sandbox = cfg.get("sandbox", True)
        merchant_id = cfg.get("merchant_id", "").strip()

        # Mock Instant Gateway for demo / testing
        if gateway == "mock" or not merchant_id:
            fake_authority = f"SIM-{int(amount_tomans)}-{int(time.time())}"
            return {
                "success": True,
                "gateway": "درگاه آزمایشی شاپرک",
                "authority": fake_authority,
                "payment_url": f"{callback_url}?Authority={fake_authority}&Status=OK",
                "is_mock": True,
            }

        # Amount in Rials for Shaparak/ZarinPal
        amount_rials = amount_tomans * 10

        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                if gateway == "zarinpal":
                    base_url = "https://sandbox.zarinpal.com" if is_sandbox else "https://payment.zarinpal.com"
                    req_url = f"{base_url}/pg/v4/payment/request.json"
                    payload = {
                        "merchant_id": merchant_id,
                        "amount": amount_rials,
                        "callback_url": callback_url,
                        "description": description,
                        "metadata": {
                            "mobile": mobile or "",
                            "email": email or "",
                        },
                    }
                    res = await client.post(req_url, json=payload)
                    data = res.json().get("data", {})
                    code = data.get("code")

                    if code == 100:
                        authority = data.get("authority")
                        pay_url = f"{base_url}/pg/StartPay/{authority}"
                        return {
                            "success": True,
                            "gateway": "زرین‌پال",
                            "authority": authority,
                            "payment_url": pay_url,
                            "fee": data.get("fee", 0),
                        }
                    else:
                        errors = res.json().get("errors", {})
                        return {
                            "success": False,
                            "error": f"زرین‌پال: {errors.get('message', 'کد خطای ' + str(code))}",
                        }

                elif gateway == "zibal":
                    url = "https://gateway.zibal.ir/v1/request"
                    payload = {
                        "merchant": merchant_id if not is_sandbox else "zibal",
                        "amount": amount_rials,
                        "callbackUrl": callback_url,
                        "description": description,
                        "mobile": mobile or "",
                    }
                    res = await client.post(url, json=payload)
                    res_data = res.json()
                    if res_data.get("result") == 100:
                        track_id = res_data.get("trackId")
                        return {
                            "success": True,
                            "gateway": "زیبال",
                            "authority": str(track_id),
                            "payment_url": f"https://gateway.zibal.ir/start/{track_id}",
                        }
                    return {
                        "success": False,
                        "error": f"زیبال: کد نتیجه {res_data.get('result')} - {res_data.get('message')}",
                    }

        except Exception as ex:
            logger.exception(f"Payment request failed: {ex}")
            return {
                "success": False,
                "error": f"خطا در اتصال به درگاه پرداخت: {str(ex)}",
            }

        return {"success": False, "error": "درگاه انتخابی پشتیبانی نمی‌شود."}
