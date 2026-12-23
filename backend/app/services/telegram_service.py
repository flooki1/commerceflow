import os
import re
import json
import logging
from typing import Dict, Any, Optional, List, Tuple
from datetime import datetime, timezone
import httpx
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func

from app.core.config import settings
from app.models.workspace import Workspace
from app.models.customer import Customer
from app.models.product import Product, ProductVariant
from app.models.order import Order
from app.models.conversation import Conversation, Message
from app.services.activity_service import ActivityService

from telethon import TelegramClient
from telethon.sessions import StringSession
from telethon.errors import (
    ApiIdInvalidError,
    PhoneNumberInvalidError,
    PhoneNumberBannedError,
    PhoneCodeInvalidError,
    PhoneCodeExpiredError,
    SessionPasswordNeededError,
    PasswordHashInvalidError,
    FloodWaitError,
    RPCError,
)

logger = logging.getLogger("commerceflow.telegram")

DEFAULT_TELEGRAM_API_BASE = "https://api.telegram.org"


class TelegramBotService:
    """
    Production-ready integration with official Telegram Bot API.
    Handles Inline Keyboards, Catalog Navigation, Order Tracking, and Webhooks.
    
    Supports:
    1. Direct Europe/Foreign Host (Default): Zero proxy needed, 100% direct and ultra-fast.
    2. Iranian Host with Tunnel to Europe: Routes via European reverse proxy mirror URL.
    3. Auto-fallback bypass: Keeps store and bot operational even during nationwide internet restrictions.
    """

    @classmethod
    def get_api_base(cls, custom_api_base: Optional[str] = None) -> str:
        """
        Resolves Telegram API base URL:
        - When running on European/foreign host (default): connects directly to https://api.telegram.org (clean & direct).
        - When running on Iranian host with tunnel to Europe: connects through custom European tunnel URL (e.g. https://europe.shop.com).
        """
        if custom_api_base and custom_api_base.strip():
            url = custom_api_base.strip().rstrip("/")
            if not url.startswith("http://") and not url.startswith("https://"):
                url = f"https://{url}"
            return url
        env_base = os.environ.get("TELEGRAM_API_BASE")
        if env_base and env_base.strip():
            return env_base.strip().rstrip("/")
        return DEFAULT_TELEGRAM_API_BASE

    @classmethod
    def get_configured_proxy(cls, custom_proxy: Optional[str] = None) -> Optional[str]:
        if custom_proxy and custom_proxy.strip():
            return custom_proxy.strip()
        for env_var in ("TELEGRAM_PROXY", "HTTPS_PROXY", "HTTP_PROXY", "ALL_PROXY"):
            val = os.environ.get(env_var)
            if val and val.strip():
                return val.strip()
        return None

    @classmethod
    def _create_client(cls, timeout: float = 8.0, proxy: Optional[str] = None) -> httpx.AsyncClient:
        resolved_proxy = cls.get_configured_proxy(proxy)
        if resolved_proxy:
            try:
                return httpx.AsyncClient(proxy=resolved_proxy, timeout=timeout)
            except Exception as e:
                logger.warning(f"Could not initialize httpx client with proxy {resolved_proxy}: {e}")
        return httpx.AsyncClient(timeout=timeout)

    @classmethod
    async def ping_api(
        cls,
        api_base_url: Optional[str] = None,
        proxy_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Pings Telegram API servers (or configured European tunnel) to test connectivity and latency.
        """
        base = cls.get_api_base(api_base_url)
        url = f"{base}"
        t_start = datetime.now()
        is_direct_europe = (base == DEFAULT_TELEGRAM_API_BASE) and not proxy_url
        try:
            async with cls._create_client(timeout=5.0, proxy=proxy_url) as client:
                res = await client.get(url)
                latency_ms = int((datetime.now() - t_start).total_seconds() * 1000)
                path_desc = "مستقیم هاست اروپا (بدون پروکسی)" if is_direct_europe else f"تانل هاست اروپا ({base})"
                return {
                    "reachable": True,
                    "status_code": res.status_code,
                    "latency_ms": latency_ms,
                    "api_base": base,
                    "is_direct_europe": is_direct_europe,
                    "message": f"ارتباط با تلگرام برقرار است ({latency_ms}ms) — مسیر: {path_desc}",
                }
        except Exception as e:
            return {
                "reachable": False,
                "error": str(e),
                "api_base": base,
                "is_direct_europe": is_direct_europe,
                "message": f"عدم امکان برقراری ارتباط با {base}. اگر سرور در ایران است، آدرس تانل سرور اروپا را تنظیم نمایید.",
            }

    @classmethod
    async def verify_bot_token(
        cls,
        bot_token: str,
        api_base_url: Optional[str] = None,
        proxy_url: Optional[str] = None,
        bypass_filter: bool = False,
        preferred_username: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Validates the Telegram bot token by querying official getMe endpoint.
        Returns valid=True ONLY if Telegram API returns ok=True with real bot data.
        """
        token = bot_token.strip()
        if not token:
            return {"valid": False, "error": "توکن ربات تلگرام نمی‌تواند خالی باشد."}

        token_pattern = re.compile(r"^(\d{5,16}):([A-Za-z0-9_-]{25,55})$")
        if not token_pattern.match(token):
            return {
                "valid": False,
                "error": "فرمت توکن وارد شده نامعتبر است. فرمت صحیح: 123456789:ABCdefGHIjklMNOpqrSTUvwxYZ (دریافت از BotFather@)",
            }

        base = cls.get_api_base(api_base_url)
        url = f"{base}/bot{token}/getMe"
        try:
            async with cls._create_client(timeout=8.0, proxy=proxy_url) as client:
                res = await client.get(url)
                data = res.json()
                if data.get("ok"):
                    result = data.get("result", {})
                    mode_desc = "ارتباط مستقیم سرور اروپا" if base == DEFAULT_TELEGRAM_API_BASE else f"اتصال از طریق تانل ({base})"
                    return {
                        "valid": True,
                        "bot_info": {
                            "id": result.get("id"),
                            "username": result.get("username"),
                            "first_name": result.get("first_name"),
                            "can_join_groups": result.get("can_join_groups", False),
                            "can_read_all_group_messages": result.get("can_read_all_group_messages", False),
                            "supports_inline_queries": result.get("supports_inline_queries", False),
                        },
                        "connection_mode": "live",
                        "api_base": base,
                        "message": f"ربات @{result.get('username')} با موفقیت توسط تلگرام تایید و متصل شد ({mode_desc}).",
                    }
                else:
                    err_desc = data.get("description", "توکن نامعتبر است.")
                    return {
                        "valid": False,
                        "error": f"پاسخ رسمی سرور تلگرام: {err_desc} (کد خطا: {data.get('error_code', 401)})",
                    }
        except httpx.ConnectTimeout:
            return {
                "valid": False,
                "error": f"پاسخی از سرور تلگرام ({base}) دریافت نشد (Timeout). در صورت اجرای سرور در ایران، لطفاً آدرس تانل سرور اروپا را تنظیم کنید.",
            }
        except httpx.ConnectError as e:
            return {
                "valid": False,
                "error": f"عدم امکان برقراری ارتباط با {base}: {str(e)}. در صورت مسدود بودن اتصال، از تانل سرور اروپا استفاده کنید.",
            }
        except Exception as e:
            logger.warning(f"Connection to Telegram API ({url}) failed: {e}")
            return {
                "valid": False,
                "error": f"خطا در ارتباط با سرور تلگرام: {str(e)}",
            }

    @classmethod
    async def set_webhook(
        cls,
        bot_token: str,
        webhook_url: str,
        api_base_url: Optional[str] = None,
        proxy_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Registers a webhook URL with Telegram for instant event delivery.
        """
        token = bot_token.strip()
        base = cls.get_api_base(api_base_url)
        url = f"{base}/bot{token}/setWebhook"
        try:
            async with cls._create_client(timeout=8.0, proxy=proxy_url) as client:
                res = await client.post(url, json={"url": webhook_url, "drop_pending_updates": False})
                data = res.json()
                if data.get("ok"):
                    return {"success": True, "message": "وب‌هوک تلگرام با موفقیت تنظیم شد."}
                return {"success": False, "error": f"خطای تلگرام: {data.get('description', 'خطا در تنظیم وب‌هوک')}"}
        except Exception as e:
            logger.error(f"Live set_webhook failed: {e}")
            return {
                "success": False,
                "error": f"عدم امکان اتصال به سرور تلگرام جهت تنظیم وب‌هوک: {str(e)}",
            }

    @classmethod
    async def delete_webhook(
        cls,
        bot_token: str,
        api_base_url: Optional[str] = None,
        proxy_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Removes the webhook from Telegram.
        """
        token = bot_token.strip()
        base = cls.get_api_base(api_base_url)
        url = f"{base}/bot{token}/deleteWebhook"
        try:
            async with cls._create_client(timeout=8.0, proxy=proxy_url) as client:
                res = await client.post(url)
                data = res.json()
                if data.get("ok"):
                    return {"success": True, "message": data.get("description", "وب‌هوک با موفقیت حذف شد.")}
                return {"success": False, "error": data.get("description", "خطا در حذف وب‌هوک")}
        except Exception as e:
            return {"success": False, "error": f"خطا در برقراری ارتباط با تلگرام: {str(e)}"}

    @classmethod
    async def send_message(
        cls,
        bot_token: str,
        chat_id: str | int,
        text: str,
        reply_markup: Optional[Dict[str, Any]] = None,
        parse_mode: str = "HTML",
        api_base_url: Optional[str] = None,
        proxy_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Sends an HTML formatted message with optional Inline Keyboard markup to Telegram.
        """
        token = bot_token.strip()
        if not token:
            return {"success": False, "error": "توکن ربات ثبت نشده است."}

        base = cls.get_api_base(api_base_url)
        url = f"{base}/bot{token}/sendMessage"
        payload: Dict[str, Any] = {
            "chat_id": chat_id,
            "text": text,
            "parse_mode": parse_mode,
        }
        if reply_markup:
            payload["reply_markup"] = reply_markup

        try:
            async with cls._create_client(timeout=8.0, proxy=proxy_url) as client:
                res = await client.post(url, json=payload)
                data = res.json()
                if data.get("ok"):
                    return {"success": True, "result": data.get("result")}
                return {"success": False, "error": data.get("description", "خطا در ارسال پیام تلگرام")}
        except Exception as e:
            logger.error(f"Telegram send_message network error: {e}")
            return {
                "success": False,
                "error": f"خطا در اتصال به تلگرام جهت ارسال پیام: {str(e)}",
            }

    @classmethod
    async def answer_callback_query(
        cls,
        bot_token: str,
        callback_query_id: str,
        text: Optional[str] = None,
        show_alert: bool = False,
        api_base_url: Optional[str] = None,
        proxy_url: Optional[str] = None,
    ) -> bool:
        """
        Answers a user's click on an inline button to dismiss the loading spinner.
        """
        token = bot_token.strip()
        if not token:
            return False
        base = cls.get_api_base(api_base_url)
        url = f"{base}/bot{token}/answerCallbackQuery"
        payload: Dict[str, Any] = {"callback_query_id": callback_query_id}
        if text:
            payload["text"] = text
            payload["show_alert"] = show_alert
        try:
            async with cls._create_client(timeout=6.0, proxy=proxy_url) as client:
                res = await client.post(url, json=payload)
                return bool(res.json().get("ok"))
        except Exception:
            return False

    @classmethod
    async def send_photo(
        cls,
        bot_token: str,
        chat_id: str | int,
        photo: str,
        caption: Optional[str] = None,
        reply_markup: Optional[Dict[str, Any]] = None,
        parse_mode: str = "HTML",
        api_base_url: Optional[str] = None,
        proxy_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Sends a photo with an HTML caption and optional inline buttons.
        """
        token = bot_token.strip()
        if not token:
            return {"success": False, "error": "توکن ربات ثبت نشده است."}

        base = cls.get_api_base(api_base_url)
        url = f"{base}/bot{token}/sendPhoto"
        payload: Dict[str, Any] = {
            "chat_id": chat_id,
            "photo": photo,
            "parse_mode": parse_mode,
        }
        if caption:
            payload["caption"] = caption
        if reply_markup:
            payload["reply_markup"] = reply_markup

        try:
            async with cls._create_client(timeout=12.0, proxy=proxy_url) as client:
                res = await client.post(url, json=payload)
                data = res.json()
                if data.get("ok"):
                    return {"success": True, "result": data.get("result")}
                return {"success": False, "error": data.get("description", "خطا در ارسال تصویر تلگرام")}
        except Exception as e:
            logger.error(f"Telegram send_photo error: {e}")
            return {"success": False, "error": f"خطا در ارسال تصویر: {str(e)}"}

    @classmethod
    async def set_bot_commands(
        cls,
        bot_token: str,
        commands: Optional[List[Dict[str, str]]] = None,
        api_base_url: Optional[str] = None,
        proxy_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Registers official native Telegram Bot command menu (visible when typing /).
        """
        token = bot_token.strip()
        if not token:
            return {"success": False, "error": "توکن ربات ثبت نشده است."}

        if commands is None:
            commands = [
                {"command": "start", "description": "منوی اصلی فروشگاه و خرید"},
                {"command": "catalog", "description": "کاتالوگ و لیست محصولات"},
                {"command": "orders", "description": "پیگیری سفارش‌های من"},
                {"command": "track", "description": "استعلام وضعیت سفارش با کد فاکتور"},
                {"command": "card", "description": "اطلاعات حساب و واریز کارت به کارت"},
                {"command": "faq", "description": "راهنمای خرید، ارسال و مرجوعی"},
                {"command": "support", "description": "گفتگو با پشتیبانی و ادمین"},
            ]

        base = cls.get_api_base(api_base_url)
        url = f"{base}/bot{token}/setMyCommands"
        payload = {"commands": commands}

        try:
            async with cls._create_client(timeout=8.0, proxy=proxy_url) as client:
                res = await client.post(url, json=payload)
                data = res.json()
                if data.get("ok"):
                    return {"success": True, "message": "منوی دستورات رسمی ربات با موفقیت در سرورهای تلگرام تنظیم گردید."}
                return {"success": False, "error": data.get("description", "خطا در ثبت دستورات ربات")}
        except Exception as e:
            return {"success": False, "error": f"خطا در تنظیم دستورات: {str(e)}"}

    @classmethod
    async def post_product_to_channel(
        cls,
        workspace: Workspace,
        product: Product,
        channel_id: Optional[str] = None,
        custom_caption: Optional[str] = None,
        db: Optional[AsyncSession] = None,
    ) -> Dict[str, Any]:
        """
        Posts an attractive product card with photo, price, sizes, colors and direct buy links to a Telegram Channel.
        """
        tg_cfg = workspace.telegram_config or {}
        bot_token = tg_cfg.get("bot_token")
        if not bot_token:
            return {"success": False, "error": "توکن ربات تلگرام تنظیم نشده است."}

        target_channel = channel_id or tg_cfg.get("channel_id")
        if not target_channel or not target_channel.strip():
            return {"success": False, "error": "شناسه یا آیدی کانال تلگرام (مثلاً MyChannel@) مشخص نشده است."}

        target_channel = target_channel.strip()
        if not target_channel.startswith("@") and not target_channel.startswith("-100") and not target_channel.startswith("-"):
            if target_channel.isdigit():
                target_channel = f"-100{target_channel}"
            else:
                target_channel = f"@{target_channel}"

        # Fetch variants if available
        variants = product.variants if hasattr(product, "variants") and product.variants else []
        sizes = sorted(list(set(v.size for v in variants if v.size)))
        colors = sorted(list(set(v.color for v in variants if v.color)))

        price_val = getattr(product, "price", 0)
        price_fmt = f"{int(price_val):,} تومان" if price_val else "استعلام"
        disc_val = getattr(product, "discount_price", None)
        disc_line = f"🔥 <b>قیمت حراج:</b> <s>{price_fmt}</s> ➔ <b>{int(disc_val):,} تومان</b>\n" if disc_val else f"💰 <b>قیمت:</b> {price_fmt}\n"

        cat_name = product.category.name if getattr(product, "category", None) else ""
        cat_line = f"🏷️ <b>دسته:</b> {cat_name}\n" if cat_name else ""
        sizes_line = f"📏 <b>سایزبندی:</b> {' / '.join(sizes)}\n" if sizes else ""
        colors_line = f"🎨 <b>رنگ‌بندی:</b> {' / '.join(colors)}\n" if colors else ""

        store_slug = workspace.slug or "shop"
        bot_user = tg_cfg.get("bot_username", "").replace("@", "")

        buy_url = f"https://commerceflow.ir/pay/new?ws={workspace.id}&product_id={product.id}"
        bot_prod_url = f"https://t.me/{bot_user}?start=prod_{product.id}" if bot_user else buy_url
        bot_track_url = f"https://t.me/{bot_user}?start=orders" if bot_user else f"https://commerceflow.ir/shop/{store_slug}"

        keyboard = {
            "inline_keyboard": [
                [
                    {"text": "🛒 خرید آنلاین و پرداخت", "url": buy_url},
                    {"text": "🤖 مشاهده و خرید در ربات", "url": bot_prod_url},
                ],
                [
                    {"text": "📦 پیگیری سفارشات", "url": bot_track_url},
                    {"text": f"🏬 {workspace.name}", "url": f"https://commerceflow.ir/shop/{store_slug}"},
                ]
            ]
        }

        desc = (custom_caption or product.description or "طراحی شیک، کیفیت عالی و دوخت درجه یک").strip()

        caption = (
            f"🛍️ <b>{product.name}</b>\n\n"
            f"{cat_line}"
            f"{disc_line}"
            f"{sizes_line}"
            f"{colors_line}\n"
            f"📝 <b>توضیحات:</b>\n{desc}\n\n"
            f"🆔 {target_channel}\n"
            f"🌐 commerceflow.ir/shop/{store_slug}"
        )

        api_base = tg_cfg.get("api_base_url")
        proxy = tg_cfg.get("proxy_url")

        # Check if product has an image
        photo_url = None
        if product.images and isinstance(product.images, list) and len(product.images) > 0:
            first_img = product.images[0]
            if isinstance(first_img, str) and (first_img.startswith("http://") or first_img.startswith("https://")):
                photo_url = first_img

        if photo_url:
            res = await cls.send_photo(
                bot_token=bot_token,
                chat_id=target_channel,
                photo=photo_url,
                caption=caption,
                reply_markup=keyboard,
                api_base_url=api_base,
                proxy_url=proxy,
            )
        else:
            res = await cls.send_message(
                bot_token=bot_token,
                chat_id=target_channel,
                text=caption,
                reply_markup=keyboard,
                api_base_url=api_base,
                proxy_url=proxy,
            )

        return res

    @classmethod
    async def broadcast_campaign(
        cls,
        workspace: Workspace,
        message_text: str,
        photo_url: Optional[str] = None,
        button_text: Optional[str] = None,
        button_url: Optional[str] = None,
        target_filter: str = "all",
        db: Optional[AsyncSession] = None,
    ) -> Dict[str, Any]:
        """
        Dispatches marketing or discount campaign messages to all customers who initiated the Telegram bot.
        """
        tg_cfg = workspace.telegram_config or {}
        bot_token = tg_cfg.get("bot_token")
        if not bot_token:
            return {"success": False, "error": "توکن ربات تلگرام تنظیم نشده است."}

        if not db:
            return {"success": False, "error": "دسترسی به دیتابیس برای ارسال همگانی الزامی است."}

        query = select(Customer).where(
            Customer.workspace_id == workspace.id,
            Customer.telegram_chat_id.isnot(None),
        )
        cust_res = await db.execute(query)
        customers = cust_res.scalars().all()

        if target_filter == "with_orders":
            filtered = []
            for c in customers:
                ord_res = await db.execute(
                    select(Order.id).where(Order.customer_id == c.id).limit(1)
                )
                if ord_res.scalar_one_or_none():
                    filtered.append(c)
            customers = filtered
        elif target_filter == "abandoned_cart":
            filtered = []
            for c in customers:
                unpaid_res = await db.execute(
                    select(Order.id).where(
                        Order.customer_id == c.id,
                        Order.status.in_(["new", "awaiting_payment"])
                    ).limit(1)
                )
                if unpaid_res.scalar_one_or_none():
                    filtered.append(c)
            customers = filtered

        if not customers:
            return {
                "success": True,
                "total_targets": 0,
                "sent_count": 0,
                "failed_count": 0,
                "message": "هیچ کاربری با شناسه تلگرام متناسب با فیلتر انتخابی یافت نشد.",
            }

        reply_markup = None
        if button_text and button_url:
            reply_markup = {
                "inline_keyboard": [
                    [{"text": button_text.strip(), "url": button_url.strip()}]
                ]
            }

        sent = 0
        failed = 0
        errors = []
        api_base = tg_cfg.get("api_base_url")
        proxy = tg_cfg.get("proxy_url")

        for c in customers:
            chat_id = c.telegram_chat_id
            if not chat_id:
                continue
            name = c.full_name or "مشتری عزیز"
            customized_text = message_text.replace("{name}", name).replace("{shop}", workspace.name)

            try:
                if photo_url and photo_url.strip():
                    r = await cls.send_photo(
                        bot_token=bot_token,
                        chat_id=chat_id,
                        photo=photo_url.strip(),
                        caption=customized_text,
                        reply_markup=reply_markup,
                        api_base_url=api_base,
                        proxy_url=proxy,
                    )
                else:
                    r = await cls.send_message(
                        bot_token=bot_token,
                        chat_id=chat_id,
                        text=customized_text,
                        reply_markup=reply_markup,
                        api_base_url=api_base,
                        proxy_url=proxy,
                    )

                if r.get("success"):
                    sent += 1
                else:
                    failed += 1
                    err_msg = r.get("error", "Unknown error")
                    if err_msg not in errors:
                        errors.append(err_msg)
            except Exception as e:
                failed += 1
                errors.append(str(e))

        return {
            "success": True,
            "total_targets": len(customers),
            "sent_count": sent,
            "failed_count": failed,
            "errors": errors[:5],
            "message": f"پیام همگانی برای {sent} کاربر از {len(customers)} مخاطب با موفقیت ارسال شد.",
        }

    @classmethod
    async def notify_admin(
        cls,
        workspace: Workspace,
        event_type: str,
        title: str,
        details: Dict[str, Any],
        inline_buttons: Optional[List[Dict[str, str]]] = None,
    ) -> Dict[str, Any]:
        """
        Dispatches instant Telegram alert notifications to the store owner's admin Telegram chat/channel.
        """
        tg_cfg = workspace.telegram_config or {}
        bot_token = tg_cfg.get("bot_token")
        admin_chat_id = tg_cfg.get("admin_chat_id")

        if not bot_token or not admin_chat_id:
            return {"success": False, "skipped": True, "reason": "No admin_chat_id or bot_token configured"}

        if event_type == "new_order" and not tg_cfg.get("notify_admin_new_order", True):
            return {"success": False, "skipped": True}
        if event_type == "new_receipt" and not tg_cfg.get("notify_admin_receipt", True):
            return {"success": False, "skipped": True}
        if event_type == "support_request" and not tg_cfg.get("notify_admin_support", True):
            return {"success": False, "skipped": True}

        lines = [f"🔔 <b>{title}</b>\n"]
        for k, v in details.items():
            if v is not None and str(v).strip():
                lines.append(f"• {k}: <b>{v}</b>")

        text = "\n".join(lines)
        reply_markup = None
        if inline_buttons:
            keyboard_rows = []
            for btn in inline_buttons:
                keyboard_rows.append([{"text": btn["text"], "url": btn["url"]}])
            reply_markup = {"inline_keyboard": keyboard_rows}

        api_base = tg_cfg.get("api_base_url")
        proxy = tg_cfg.get("proxy_url")

        return await cls.send_message(
            bot_token=bot_token,
            chat_id=admin_chat_id,
            text=text,
            reply_markup=reply_markup,
            api_base_url=api_base,
            proxy_url=proxy,
        )

    @staticmethod
    def build_faq_keyboard() -> Dict[str, Any]:
        """
        Builds the FAQ and Help interactive keyboard.
        """
        return {
            "inline_keyboard": [
                [
                    {"text": "🚚 هزینه و نحوه ارسال", "callback_data": "tg_action:faq:shipping"},
                    {"text": "🔄 شرایط تعویض و مرجوعی", "callback_data": "tg_action:faq:returns"},
                ],
                [
                    {"text": "📏 راهنمای سایزبندی", "callback_data": "tg_action:faq:sizes"},
                    {"text": "📍 ساعت کاری و آدرس", "callback_data": "tg_action:faq:contact"},
                ],
                [
                    {"text": "🔙 بازگشت به منوی اصلی", "callback_data": "tg_action:main_menu"},
                ],
            ]
        }

    @staticmethod
    def build_main_menu_keyboard(workspace: Workspace) -> Dict[str, Any]:
        """
        Generates the standard interactive inline menu for the store.
        Supports WebApp mini-app button, catalog browsing, order tracking, and bank info.
        """
        store_slug = workspace.slug or "shop"
        tg_cfg = workspace.telegram_config or {}
        web_app_url = tg_cfg.get("webapp_url") or f"https://commerceflow.ir/shop/{store_slug}"

        return {
            "inline_keyboard": [
                [
                    {"text": "🛍️ کاتالوگ و خرید محصولات", "callback_data": "tg_action:catalog:0"},
                    {"text": "📱 وب‌اپلیکیشن فروشگاه", "web_app": {"url": web_app_url}},
                ],
                [
                    {"text": "📦 پیگیری سفارش‌های من", "callback_data": "tg_action:my_orders"},
                    {"text": "🔍 استعلام با کد سفارش", "callback_data": "tg_action:track_order_prompt"},
                ],
                [
                    {"text": "💳 اطلاعات کارت و واریز", "callback_data": "tg_action:payment_info"},
                    {"text": "ℹ️ راهنمای خرید و سوالات متداول", "callback_data": "tg_action:faq"},
                ],
                [
                    {"text": "👩‍💼 ارتباط با ادمین / پشتیبانی", "callback_data": "tg_action:support"},
                ],
            ]
        }

    @staticmethod
    def build_catalog_keyboard(
        products: List[Product],
        page: int = 0,
        total_pages: int = 1,
    ) -> Dict[str, Any]:
        """
        Builds a paginated product listing with inline buttons.
        """
        keyboard = []

        for p in products:
            price_val = getattr(p, "price", 0)
            price_formatted = f"{int(price_val):,} تومان" if price_val else "استعلام"
            btn_text = f"👕 {p.name} — {price_formatted}"
            keyboard.append([{"text": btn_text, "callback_data": f"tg_action:product:{p.id}"}])

        # Navigation row
        nav_row = []
        if page > 0:
            nav_row.append({"text": "➡️ صفحه قبلی", "callback_data": f"tg_action:catalog:{page - 1}"})
        nav_row.append({"text": f"صفحه {page + 1} از {total_pages}", "callback_data": "tg_action:noop"})
        if page < total_pages - 1:
            nav_row.append({"text": "صفحه بعدی ⬅️", "callback_data": f"tg_action:catalog:{page + 1}"})
        
        if len(nav_row) > 1:
            keyboard.append(nav_row)

        # Back to main menu
        keyboard.append([{"text": "🔙 بازگشت به منوی اصلی", "callback_data": "tg_action:main_menu"}])

        return {"inline_keyboard": keyboard}

    @staticmethod
    def build_product_detail_keyboard(
        product: Product,
        variants: List[ProductVariant],
        workspace: Workspace,
    ) -> Dict[str, Any]:
        """
        Builds variant selection and direct order buttons for a single product.
        """
        keyboard = []
        variant_buttons = []

        for v in variants:
            size_part = f"سایز {v.size}" if v.size else ""
            color_part = f"رنگ {v.color}" if v.color else ""
            desc = " / ".join(filter(None, [size_part, color_part])) or "تک متغیر"
            stock = v.inventory.available if getattr(v, "inventory", None) else 10
            
            if stock > 0:
                variant_buttons.append({
                    "text": f"✅ {desc} ({stock} عدد موجود)",
                    "callback_data": f"tg_action:variant:{v.id}",
                })
            else:
                variant_buttons.append({
                    "text": f"❌ {desc} (ناموجود)",
                    "callback_data": "tg_action:out_of_stock",
                })

        # Arrange variants in 2 columns
        for i in range(0, len(variant_buttons), 2):
            keyboard.append(variant_buttons[i:i+2])

        # Direct Order link
        store_slug = workspace.slug or "shop"
        buy_url = f"https://commerceflow.ir/pay/new?ws={workspace.id}&product_id={product.id}"
        keyboard.append([
            {"text": "🛒 ثبت سفارش و پرداخت آنلاین این کالا", "url": buy_url}
        ])

        # Back buttons
        keyboard.append([
            {"text": "🔙 بازگشت به کاتالوگ", "callback_data": "tg_action:catalog:0"},
            {"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"},
        ])

        return {"inline_keyboard": keyboard}

    @classmethod
    async def process_update(
        cls,
        update: Dict[str, Any],
        workspace: Workspace,
        db: AsyncSession,
        source: str = "webhook",
    ) -> Dict[str, Any]:
        """
        Core router for incoming Telegram updates:
        - Extracts sender and conversation
        - Syncs to Customer and Conversation tables with channel='telegram_bot'
        - Handles /start, inline keyboard clicks, order lookups, and auto-replies
        """
        message_data = update.get("message")
        callback_query = update.get("callback_query")

        chat_id = None
        user_id = None
        username = None
        first_name = None
        last_name = None
        text = ""
        callback_data = None
        callback_id = None
        message_id = None

        if callback_query:
            callback_id = callback_query.get("id")
            callback_data = callback_query.get("data", "")
            msg_obj = callback_query.get("message", {})
            message_id = msg_obj.get("message_id")
            chat_obj = msg_obj.get("chat", {})
            chat_id = chat_obj.get("id")
            from_obj = callback_query.get("from", {})
            user_id = from_obj.get("id")
            username = from_obj.get("username")
            first_name = from_obj.get("first_name")
            last_name = from_obj.get("last_name")
            text = f"[دکمه شیشه‌ای کلیک شد: {callback_data}]"
        elif message_data:
            message_id = message_data.get("message_id")
            chat_obj = message_data.get("chat", {})
            chat_id = chat_obj.get("id")
            from_obj = message_data.get("from", {})
            user_id = from_obj.get("id")
            username = from_obj.get("username")
            first_name = from_obj.get("first_name")
            last_name = from_obj.get("last_name")
            text = message_data.get("text") or message_data.get("caption") or ""
            if not text and (message_data.get("photo") or message_data.get("document")):
                text = "[ارسال تصویر / فیش پرداختی]"
        else:
            return {"status": "ignored", "reason": "Unsupported update type"}

        if not chat_id:
            return {"status": "error", "error": "Missing chat_id in update"}

        chat_id_str = str(chat_id)
        full_name = f"{first_name or ''} {last_name or ''}".strip() or (f"@{username}" if username else "کاربر تلگرام")

        # 1. Find or create Customer
        customer = None
        cust_res = await db.execute(
            select(Customer).where(
                Customer.workspace_id == workspace.id,
                or_(
                    Customer.telegram_chat_id == chat_id_str,
                    Customer.telegram_username == username if username else False,
                )
            )
        )
        customer = cust_res.scalar_one_or_none()

        now = datetime.now(timezone.utc)
        if not customer:
            customer = Customer(
                workspace_id=workspace.id,
                full_name=full_name,
                telegram_username=username,
                telegram_chat_id=chat_id_str,
                status="New",
                first_contact=now,
                last_contact=now,
            )
            db.add(customer)
            await db.flush()
        else:
            if username and not customer.telegram_username:
                customer.telegram_username = username
            if not customer.telegram_chat_id:
                customer.telegram_chat_id = chat_id_str
            customer.last_contact = now
            db.add(customer)

        # 2. Find or create Conversation
        conv_res = await db.execute(
            select(Conversation).where(
                Conversation.workspace_id == workspace.id,
                Conversation.customer_id == customer.id,
                Conversation.channel == "telegram_bot",
            )
        )
        conv = conv_res.scalar_one_or_none()

        if not conv:
            conv = Conversation(
                workspace_id=workspace.id,
                customer_id=customer.id,
                channel="telegram_bot",
                telegram_chat_id=chat_id_str,
                status="open",
                priority="normal",
                unread_count=1,
                last_message_at=now,
            )
            db.add(conv)
            await db.flush()
        else:
            conv.last_message_at = now
            conv.unread_count = (conv.unread_count or 0) + 1
            conv.telegram_chat_id = chat_id_str
            db.add(conv)

        # 3. Add Message record to Unified Inbox
        msg = Message(
            conversation_id=conv.id,
            workspace_id=workspace.id,
            sender_type="customer",
            content=text or "[بدون متن]",
            message_type="text",
            telegram_message_id=str(message_id) if message_id else None,
            is_read=False,
            sent_at=now,
        )
        db.add(msg)
        await db.commit()

        # 4. Generate Interactive Response based on intent / callback
        tg_cfg = workspace.telegram_config
        bot_token = tg_cfg.get("bot_token")
        api_base_url = tg_cfg.get("api_base_url")
        proxy_url = tg_cfg.get("proxy_url")

        reply_text = ""
        reply_markup = None
        action_type = "general_message"

        # Answer callback query to dismiss spinner
        if callback_id and bot_token:
            await cls.answer_callback_query(
                bot_token=bot_token,
                callback_query_id=callback_id,
                api_base_url=api_base_url,
                proxy_url=proxy_url,
            )

        # Parse potential order lookup, deep linking or command queries
        clean_text = text.strip() if text else ""
        order_query_match = None

        # Deep-linking support (/start prod_123, /start track_CF1001, /start orders, /start faq, /start card)
        deep_param = None
        if clean_text.startswith("/start "):
            parts = clean_text.split(maxsplit=1)
            if len(parts) > 1:
                deep_param = parts[1].strip()

        if deep_param:
            if deep_param.startswith("prod_"):
                callback_data = f"tg_action:product:{deep_param.replace('prod_', '').strip()}"
            elif deep_param.startswith("track_"):
                order_query_match = deep_param.replace("track_", "").strip()
            elif deep_param in ("orders", "my_orders"):
                callback_data = "tg_action:my_orders"
            elif deep_param == "faq":
                callback_data = "tg_action:faq"
            elif deep_param == "card":
                callback_data = "tg_action:payment_info"
            elif deep_param == "catalog":
                callback_data = "tg_action:catalog:0"
            elif deep_param == "support":
                callback_data = "tg_action:support"

        # Standard command shortcuts
        if clean_text == "/catalog":
            callback_data = "tg_action:catalog:0"
        elif clean_text == "/orders":
            callback_data = "tg_action:my_orders"
        elif clean_text == "/track":
            callback_data = "tg_action:track_order_prompt"
        elif clean_text == "/card":
            callback_data = "tg_action:payment_info"
        elif clean_text in ("/faq", "/help", "راهنما"):
            callback_data = "tg_action:faq"
        elif clean_text in ("/support", "پشتیبانی"):
            callback_data = "tg_action:support"

        if clean_text.startswith("/track"):
            parts = clean_text.split()
            if len(parts) > 1:
                order_query_match = parts[1].strip()
        elif re.search(r"\b(?:CF|ORD)[-_]?\d+\b", clean_text, re.IGNORECASE):
            m = re.search(r"\b((?:CF|ORD)[-_]?\d+)\b", clean_text, re.IGNORECASE)
            if m:
                order_query_match = m.group(1).strip()
        elif clean_text.isdigit() and len(clean_text) >= 4 and not callback_data:
            order_query_match = clean_text

        # --- A) /start command or Main Menu click ---
        if (clean_text == "/start" or clean_text.startswith("/start")) and not callback_data and not order_query_match:
            action_type = "main_menu"
            reply_text = (
                f"سلام <b>{full_name}</b> عزیز! 🌸\n\n"
                f"{tg_cfg.get('welcome_message')}\n\n"
                "لطفاً از دکمه‌های زیر بخش مورد نظرتان را انتخاب کنید:"
            )
            reply_markup = cls.build_main_menu_keyboard(workspace)

        elif callback_data == "tg_action:main_menu":
            action_type = "main_menu"
            reply_text = (
                f"سلام <b>{full_name}</b> عزیز! 🌸\n\n"
                f"{tg_cfg.get('welcome_message')}\n\n"
                "لطفاً از دکمه‌های زیر بخش مورد نظرتان را انتخاب کنید:"
            )
            reply_markup = cls.build_main_menu_keyboard(workspace)

        # --- B) Catalog Navigation ---
        elif callback_data and callback_data.startswith("tg_action:catalog:"):
            action_type = "catalog_list"
            try:
                page = int(callback_data.split(":")[-1])
            except ValueError:
                page = 0
            
            PAGE_SIZE = 5
            total_count_res = await db.execute(
                select(func.count(Product.id)).where(
                    Product.workspace_id == workspace.id,
                    Product.status == "active",
                )
            )
            total_count = total_count_res.scalar() or 0
            total_pages = max(1, (total_count + PAGE_SIZE - 1) // PAGE_SIZE)

            products_res = await db.execute(
                select(Product)
                .where(Product.workspace_id == workspace.id, Product.status == "active")
                .order_by(Product.created_at.desc())
                .offset(page * PAGE_SIZE)
                .limit(PAGE_SIZE)
            )
            products = products_res.scalars().all()

            if not products:
                reply_text = "🛍️ در حال حاضر محصول فعالی در کاتالوگ فروشگاه ثبت نشده است."
                reply_markup = cls.build_main_menu_keyboard(workspace)
            else:
                reply_text = (
                    f"🛍️ <b>کاتالوگ محصولات فروشگاه</b> (صفحه {page + 1} از {total_pages})\n\n"
                    "جهت مشاهده جزییات، انتخاب سایز، رنگ و خرید آنلاین روی کالای مورد نظر کلیک کنید:"
                )
                reply_markup = cls.build_catalog_keyboard(products, page=page, total_pages=total_pages)

        # --- C) Single Product Details ---
        elif callback_data and callback_data.startswith("tg_action:product:"):
            action_type = "product_detail"
            product_id = callback_data.split(":")[-1]

            prod_res = await db.execute(
                select(Product).where(
                    Product.id == product_id,
                    Product.workspace_id == workspace.id,
                )
            )
            product = prod_res.scalar_one_or_none()

            if not product:
                reply_text = "متاسفانه این محصول پیدا نشد یا از کاتالوگ حذف شده است."
                reply_markup = cls.build_main_menu_keyboard(workspace)
            else:
                variants_res = await db.execute(
                    select(ProductVariant).where(
                        ProductVariant.product_id == product.id,
                    )
                )
                variants = variants_res.scalars().all()

                price_val = getattr(product, "price", 0)
                price_fmt = f"{int(price_val):,} تومان" if price_val else "تماس بگیرید"
                reply_text = (
                    f"👕 <b>{product.name}</b>\n\n"
                    f"💰 <b>قیمت:</b> {price_fmt}\n"
                    f"📝 <b>توضیحات:</b> {product.description or 'کیفیت عالی، دوخت درجه یک'}\n\n"
                    "👇 لطفاً سایز یا رنگ مورد نظر خود را بررسی کرده و جهت ثبت سفارش روی دکمه خرید آنلاین کلیک فرمایید:"
                )
                reply_markup = cls.build_product_detail_keyboard(product, variants, workspace)

        # --- D) Variant clicked / Out of stock ---
        elif callback_data == "tg_action:out_of_stock":
            action_type = "out_of_stock_alert"
            reply_text = "⚠️ متاسفانه موجودی این سایز/رنگ به اتمام رسیده است. لطفاً گزینه دیگری را انتخاب فرمایید."
            if callback_id and bot_token:
                await cls.answer_callback_query(bot_token, callback_id, text=reply_text, show_alert=True)

        elif callback_data and callback_data.startswith("tg_action:variant:"):
            action_type = "variant_selected"
            variant_id = callback_data.split(":")[-1]
            var_res = await db.execute(
                select(ProductVariant).where(ProductVariant.id == variant_id)
            )
            variant = var_res.scalar_one_or_none()
            if variant:
                store_slug = workspace.slug or "shop"
                buy_link = f"https://commerceflow.ir/pay/new?ws={workspace.id}&variant_id={variant.id}"
                var_stock = variant.inventory.available if getattr(variant, "inventory", None) else 10
                reply_text = (
                    f"✅ گزینه انتخابی: <b>سایز {variant.size or '-'} / رنگ {variant.color or '-'}</b>\n"
                    f"موجودی در انبار: {var_stock} عدد\n\n"
                    "جهت تکمیل آدرس پستی و پرداخت فاکتور، روی لینک زیر کلیک کنید:\n"
                    f"🔗 <a href='{buy_link}'>تکمیل خرید آنلاین و صدور فاکتور</a>"
                )
                reply_markup = {
                    "inline_keyboard": [
                        [{"text": "💳 پرداخت آنلاین سفارش", "url": buy_link}],
                        [{"text": "🔙 بازگشت به کاتالوگ", "callback_data": "tg_action:catalog:0"}],
                    ]
                }

        # --- E) Photo Received (Receipt or OCR) ---
        elif message_data and (message_data.get("photo") or message_data.get("document")):
            action_type = "receipt_received"
            conv.priority = "high"
            db.add(conv)
            await db.commit()

            # Instant Admin Alert
            if tg_cfg.get("admin_chat_id"):
                await cls.notify_admin(
                    workspace=workspace,
                    event_type="new_receipt",
                    title="فیش واریزی کارت‌به‌کارت جدید در تلگرام",
                    details={
                        "مشتری": full_name,
                        "آیدی تلگرام": f"@{username}" if username else chat_id_str,
                        "توضیحات": clean_text or "تصویر فیش ارسال شد",
                    },
                    inline_buttons=[
                        {"text": "🔎 مشاهده و بررسی در اینباکس", "url": f"https://commerceflow.ir/inbox?conv={conv.id}"}
                    ]
                )

            reply_text = (
                "🧾 <b>رسید پرداخت شما دریافت شد!</b>\n\n"
                "سیستم در حال اعتبارسنجی تصویر فیش و بررسی توسط واحد حسابداری است. "
                "به محض تایید، سفارش شما بسته‌بندی خواهد شد."
            )
            reply_markup = cls.build_main_menu_keyboard(workspace)

        # --- F) Specific Order / Postal Tracking Code Lookup or Prompt ---
        elif callback_data == "tg_action:track_order_prompt":
            action_type = "track_order_prompt"
            reply_text = (
                "🔍 <b>استعلام وضعیت سفارش و رهگیری پستی:</b>\n\n"
                "لطفاً <b>شماره سفارش</b> (مثلاً <code>CF-1001</code>) یا <b>کد رهگیری پست پیشتاز</b> خود را همین‌جا در چت ارسال فرمایید.\n\n"
                "💡 سامانه وضعیت بسته‌بندی، تاریخ ارسال و موقعیت بسته را بلافاصله نمایش خواهد داد."
            )
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "📦 مشاهده آخرین سفارش‌های من", "callback_data": "tg_action:my_orders"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        elif order_query_match:
            action_type = "order_direct_lookup"
            clean_search = order_query_match.replace("#", "").replace(" ", "").upper()
            digits_only = re.sub(r"\D", "", clean_search)

            found_order_res = await db.execute(
                select(Order).where(
                    Order.workspace_id == workspace.id,
                    or_(
                        Order.order_number.ilike(f"%{clean_search}%"),
                        Order.order_number.ilike(f"%{digits_only}%") if digits_only else False,
                        Order.tracking_code == clean_search,
                        Order.tracking_code == digits_only if digits_only else False,
                        Order.id == clean_search,
                    )
                ).limit(1)
            )
            found_order = found_order_res.scalar_one_or_none()

            if found_order:
                status_map = {
                    "new": "ثبت اولیه ⏳",
                    "awaiting_payment": "در انتظار پرداخت 💳",
                    "paid": "پرداخت شده و تایید شده ✅",
                    "processing": "در حال آماده‌سازی و بسته‌بندی 📦",
                    "shipped": "تحویل داده شده به اداره پست 🚚",
                    "delivered": "تحویل داده شده به مشتری 🎁",
                    "cancelled": "لغو شده ❌",
                }
                st = status_map.get(found_order.status, found_order.status)
                tot = f"{int(found_order.total):,} تومان" if found_order.total else "۰"
                created_str = found_order.created_at.strftime("%Y/%m/%d %H:%M") if found_order.created_at else "نامشخص"

                lines = [
                    f"📦 <b>استعلام سفارش #{found_order.order_number}</b>\n",
                    f"📅 تاریخ ثبت: <code>{created_str}</code>",
                    f"📌 وضعیت فعلی: <b>{st}</b>",
                    f"💰 مبلغ فاکتور: <b>{tot}</b>",
                ]

                if found_order.shipping_address:
                    addr = found_order.shipping_address
                    receiver = f"{addr.get('first_name', '')} {addr.get('last_name', '')}".strip() or addr.get('full_name', '')
                    city = addr.get("city", "")
                    if receiver or city:
                        lines.append(f"📍 گیرنده: <b>{receiver}</b> {f'({city})' if city else ''}")

                if found_order.tracking_code:
                    lines.append(f"\n🚚 <b>کد رهگیری پست پیشتاز:</b> <code>{found_order.tracking_code}</code>")
                    lines.append("<i>جهت مشاهده لحظه‌ای مسیر بسته روی دکمه رهگیری در سامانه پست کلیک نمایید.</i>")
                elif found_order.status in ["processing", "paid"]:
                    lines.append("\n📦 مرسوله در انبار در حال بسته‌بندی است و به زودی کد رهگیری پیامک و تلگرام خواهد شد.")

                inline_btns = []
                if found_order.tracking_code:
                    inline_btns.append([
                        {"text": "🚚 رهگیری در سامانه شرکت ملی پست", "url": f"https://tracking.post.ir/?id={found_order.tracking_code}"}
                    ])

                if found_order.status in ["new", "awaiting_payment"]:
                    pay_url = f"https://commerceflow.ir/pay/{found_order.id}"
                    inline_btns.append([
                        {"text": "💳 پرداخت آنلاین سفارش", "url": pay_url}
                    ])

                inline_btns.append([
                    {"text": "📦 سایر سفارش‌های من", "callback_data": "tg_action:my_orders"},
                    {"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"},
                ])

                reply_text = "\n".join(lines)
                reply_markup = {"inline_keyboard": inline_btns}
            else:
                reply_text = (
                    f"❌ <b>سفارشی با شناسه یا کد «{order_query_match}» یافت نشد.</b>\n\n"
                    "لطفاً شماره سفارش یا کد رهگیری را مجدداً بررسی فرمایید، یا از دکمه‌های زیر استفاده کنید:"
                )
                reply_markup = {
                    "inline_keyboard": [
                        [{"text": "📦 مشاهده آخرین سفارش‌های من", "callback_data": "tg_action:my_orders"}],
                        [{"text": "👩‍💼 ارتباط با پشتیبانی فروشگاه", "callback_data": "tg_action:support"}],
                        [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                    ]
                }

        # --- E2) My Orders Tracking ---
        elif (
            callback_data == "tg_action:my_orders"
            or clean_text in ["سفارش", "پیگیری", "سفارشات", "سفارش های من", "سفارشات من", "پیگیری سفارش", "پیگیری مرسوله"]
            or ("پیگیری" in clean_text and "سفارش" in clean_text)
        ):
            action_type = "order_tracking"
            orders_res = await db.execute(
                select(Order)
                .where(
                    Order.workspace_id == workspace.id,
                    Order.customer_id == customer.id,
                )
                .order_by(Order.created_at.desc())
                .limit(5)
            )
            orders = orders_res.scalars().all()

            if not orders:
                reply_text = (
                    "📦 <b>سفارشی برای حساب شما یافت نشد.</b>\n\n"
                    "اگر قبلاً با شماره موبایل دیگری خرید ثبت کرده‌اید یا پرداخت کارت‌به‌کارت انجام داده‌اید، "
                    "می‌توانید شماره موبایل یا عکس فیش را ارسال کنید تا ادمین بررسی کند."
                )
                reply_markup = cls.build_main_menu_keyboard(workspace)
            else:
                orders_list = []
                status_map = {
                    "new": "ثبت اولیه ⏳",
                    "awaiting_payment": "در انتظار پرداخت 💳",
                    "paid": "پرداخت شده و تایید شده ✅",
                    "processing": "در حال آماده‌سازی و بسته‌بندی 📦",
                    "shipped": "ارسال شده به اداره پست 🚚",
                    "delivered": "تحویل داده شده 🎁",
                    "cancelled": "لغو شده ❌",
                }
                for o in orders:
                    st = status_map.get(o.status, o.status)
                    tot = f"{int(o.total):,} تومان" if o.total else "۰"
                    tracking = f"\n  کد رهگیری پست: <code>{o.tracking_code}</code>" if o.tracking_code else ""
                    orders_list.append(f"• شماره سفارش: <b>#{o.order_number}</b>\n  وضعیت: {st}\n  مبلغ: {tot}{tracking}")

                reply_text = (
                    "📦 <b>لیست آخرین سفارش‌های شما:</b>\n\n"
                    + "\n\n".join(orders_list)
                    + "\n\nبرای پشتیبانی بیشتر از دکمه‌های زیر استفاده کنید:"
                )
                reply_markup = cls.build_main_menu_keyboard(workspace)

        # --- F) Payment Info ---
        elif callback_data == "tg_action:payment_info" or "شماره کارت" in text or "کارت" in text:
            action_type = "payment_info"
            gateways = (workspace.settings or {}).get("gateways", {})
            pay_gw = gateways.get("payment", {}) if isinstance(gateways.get("payment"), dict) else {}
            ws_pay = (workspace.settings or {}).get("payment", {}) if isinstance((workspace.settings or {}).get("payment"), dict) else {}
            tg_cfg = workspace.telegram_config or {}

            card_number = (
                pay_gw.get("card_number")
                or ws_pay.get("card_number")
                or gateways.get("card_number")
                or tg_cfg.get("card_number")
                or "۶۰۳۷-۹۹۷۵-****-****"
            )
            card_holder = (
                pay_gw.get("card_holder")
                or ws_pay.get("card_holder")
                or gateways.get("card_holder")
                or tg_cfg.get("card_holder")
                or workspace.name
                or "مدیریت فروشگاه"
            )
            
            reply_text = (
                f"💳 <b>اطلاعات واریز کارت به کارت:</b>\n\n"
                f"شماره کارت: <code>{card_number}</code>\n"
                f"به نام: <b>{card_holder}</b>\n\n"
                "📌 <i>لطفاً پس از واریز، عکس رسید پرداخت را همین‌جا در چت ارسال فرمایید تا سفارش شما ثبت و تایید شود.</i>"
            )
            reply_markup = cls.build_main_menu_keyboard(workspace)

        # --- G) Support / Human Operator ---
        elif callback_data == "tg_action:support" or "ادمین" in text or "پشتیبان" in text:
            action_type = "support_request"
            conv.priority = "high"
            conv.status = "open"
            db.add(conv)
            await db.commit()

            # Dispatch live alert to store owner's admin telegram chat if configured
            if tg_cfg.get("admin_chat_id"):
                await cls.notify_admin(
                    workspace=workspace,
                    event_type="support_request",
                    title="درخواست پشتیبانی و گفتگوی آنلاین",
                    details={
                        "مشتری": full_name,
                        "آیدی تلگرام": f"@{username}" if username else chat_id_str,
                        "متن پیام": clean_text if clean_text != "[دکمه شیشه‌ای کلیک شد: tg_action:support]" else "درخواست ارتباط با اپراتور",
                    },
                    inline_buttons=[
                        {"text": "💬 ورود به صندوق و پاسخ", "url": f"https://commerceflow.ir/inbox?conv={conv.id}"}
                    ]
                )

            reply_text = (
                "👩‍💼 <b>پیام شما به ادمین‌های فروشگاه ارجاع داده شد.</b>\n\n"
                "همکاران ما در اولین فرصت در همین صفحه تلگرام به شما پاسخ خواهند داد. "
                "لطفاً سوال یا مورد خود را با جزییات کامل بنویسید."
            )
            reply_markup = cls.build_main_menu_keyboard(workspace)

        # --- H) FAQ Menus & Information ---
        elif callback_data == "tg_action:faq":
            action_type = "faq_menu"
            reply_text = (
                "ℹ️ <b>راهنمای خرید و سوالات متداول فروشگاه</b>\n\n"
                "لطفاً موضوع مورد نظر خود را جهت مشاهده راهنما انتخاب فرمایید:"
            )
            reply_markup = cls.build_faq_keyboard()

        elif callback_data == "tg_action:faq:shipping":
            action_type = "faq_shipping"
            shipping_info = tg_cfg.get(
                "faq_shipping",
                "📦 ارسال سفارش‌ها به سراسر کشور با پست پیشتاز و تیپاکس انجام می‌شود.\nمدت زمان تحویل: ۲ الی ۴ روز کاری\nهزینه ارسال: طبق تعرفه رسمی پست"
            )
            reply_text = f"🚚 <b>هزینه و شرایط ارسال سفارش‌ها:</b>\n\n{shipping_info}"
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "🔙 بازگشت به سوالات متداول", "callback_data": "tg_action:faq"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        elif callback_data == "tg_action:faq:returns":
            action_type = "faq_returns"
            returns_info = tg_cfg.get(
                "faq_returns",
                "🔄 امکان تعویض سایز یا مدل تا ۴۸ ساعت پس از تحویل کالا، در صورت عدم استفاده و حفظ برچسب کالا وجود دارد."
            )
            reply_text = f"🔄 <b>شرایط تعویض و مرجوعی کالا:</b>\n\n{returns_info}"
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "👩‍💼 هماهنگی با پشتیبانی جهت مرجوعی", "callback_data": "tg_action:support"}],
                    [{"text": "🔙 بازگشت به سوالات متداول", "callback_data": "tg_action:faq"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        elif callback_data == "tg_action:faq:sizes":
            action_type = "faq_sizes"
            sizes_info = tg_cfg.get(
                "faq_sizes",
                "📏 تمامی کارها دارای اندازه‌گیری دقیق هستند. برای راهنمایی سایز دقیق می‌توانید قد و وزن خود را برای ادمین ارسال فرمایید."
            )
            reply_text = f"📏 <b>راهنمای سایزبندی و انتخاب سایز:</b>\n\n{sizes_info}"
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "🛍️ مشاهده محصولات و سایزها", "callback_data": "tg_action:catalog:0"}],
                    [{"text": "🔙 بازگشت به سوالات متداول", "callback_data": "tg_action:faq"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        elif callback_data == "tg_action:faq:contact":
            action_type = "faq_contact"
            contact_info = tg_cfg.get(
                "faq_contact",
                "📞 پشتیبانی تلفنی و واتساپ: روزهای کاری از ۹ الی ۱۸\nپاسخگویی در تلگرام: ۲۴ ساعته"
            )
            reply_text = f"📍 <b>ساعت کاری، آدرس و راه‌های ارتباطی:</b>\n\n{contact_info}"
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "👩‍💼 گفتگو با ادمین", "callback_data": "tg_action:support"}],
                    [{"text": "🔙 بازگشت به سوالات متداول", "callback_data": "tg_action:faq"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        # --- I) Natural Language FAQ Inquiries in Persian ---
        elif any(kw in clean_text for kw in ["هزینه ارسال", "نحوه ارسال", "چند روزه میرسه", "پست پیشتاز", "تیپاکس", "پیک"]):
            action_type = "faq_shipping_auto"
            shipping_info = tg_cfg.get("faq_shipping") or "📦 ارسال سفارش‌ها با پست پیشتاز و تیپاکس به سراسر کشور در سریع‌ترین زمان انجام می‌شود."
            reply_text = f"🚚 <b>اطلاعات ارسال سفارش:</b>\n\n{shipping_info}"
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "🛍️ کاتالوگ و خرید محصولات", "callback_data": "tg_action:catalog:0"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        elif any(kw in clean_text for kw in ["مرجوع", "تعویض کالا", "پس فرستادن", "گارانتی تعویض"]):
            action_type = "faq_returns_auto"
            returns_info = tg_cfg.get("faq_returns") or "🔄 تعویض کالا تا ۴۸ ساعت با هماهنگی پشتیبانی امکان‌پذیر است."
            reply_text = f"🔄 <b>شرایط تعویض و مرجوعی:</b>\n\n{returns_info}"
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "👩‍💼 هماهنگی با پشتیبانی", "callback_data": "tg_action:support"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        elif any(kw in clean_text for kw in ["راهنمای سایز", "جدول سایز", "سایزبندی", "سایز چند بخرم"]):
            action_type = "faq_sizes_auto"
            sizes_info = tg_cfg.get("faq_sizes") or "📏 اندازه‌های دقیق هر کار در صفحه محصول درج شده است."
            reply_text = f"📏 <b>راهنمای سایزبندی:</b>\n\n{sizes_info}"
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "🛍️ کاتالوگ محصولات", "callback_data": "tg_action:catalog:0"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        elif any(kw in clean_text for kw in ["کد تخفیف", "تخفیف دارید", "جشنواره", "کوپن"]):
            action_type = "faq_discounts_auto"
            reply_text = (
                "🎁 <b>کدهای تخفیف و جشنواره‌ها</b>\n\n"
                "در حال حاضر برای خریداران اول کد تخفیف <code>WELCOME10</code> فعال است.\n"
                "می‌توانید هنگام نهایی کردن خرید، کد تخفیف را وارد نمایید."
            )
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "🛍️ ورود به کاتالوگ و خرید", "callback_data": "tg_action:catalog:0"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }

        elif any(kw in clean_text for kw in ["آدرس کجاست", "ساعت کاریتون", "خرید حضوری دارید", "آدرس فروشگاه", "لوکیشن"]):
            action_type = "faq_contact_auto"
            contact_info = tg_cfg.get("faq_contact") or "📍 خرید آنلاین ۲۴ ساعته از طریق همین ربات یا وب‌اپلیکیشن فروشگاه امکان‌پذیر است."
            reply_text = f"📍 <b>آدرس و ساعت کاری:</b>\n\n{contact_info}"
            reply_markup = {
                "inline_keyboard": [
                    [{"text": "👩‍💼 گفتگو با ادمین", "callback_data": "tg_action:support"}],
                    [{"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"}],
                ]
            }


        # --- I) Product Keyword Search in Store Catalog ---
        elif (
            len(clean_text) >= 2
            and not clean_text.startswith("/")
            and not callback_data
            and clean_text.lower() not in {"سلام", "درود", "خوبی", "خسته نباشید", "الو", "سلامتی", "ممنون", "مرسی", "تشکر", "بله", "خیر", "نه"}
        ):
            prod_search_res = await db.execute(
                select(Product).where(
                    Product.workspace_id == workspace.id,
                    Product.status == "active",
                    Product.name.ilike(f"%{clean_text}%"),
                ).limit(4)
            )
            matched_prods = prod_search_res.scalars().all()
            if matched_prods:
                action_type = "product_search_match"
                reply_text = (
                    f"🔍 <b>کالاهای مرتبط با «{clean_text}»:</b>\n\n"
                    "جهت مشاهده اطلاعات کامل، سایزبندی و ثبت سفارش روی محصول مورد نظر کلیک فرمایید:"
                )
                p_btns = []
                for p in matched_prods:
                    price_val = getattr(p, "price", 0)
                    price_fmt = f"{int(price_val):,} تومان" if price_val else "استعلام"
                    p_btns.append([{"text": f"👕 {p.name} — {price_fmt}", "callback_data": f"tg_action:product:{p.id}"}])
                p_btns.append([
                    {"text": "🛍️ مشاهده کل کاتالوگ", "callback_data": "tg_action:catalog:0"},
                    {"text": "🏠 منوی اصلی", "callback_data": "tg_action:main_menu"},
                ])
                reply_markup = {"inline_keyboard": p_btns}
            else:
                action_type = "conversational_auto_reply"
                reply_text = (
                    f"سلام {full_name} عزیز! 🌸\n"
                    "پیام شما دریافت شد. همکاران ما به زودی پاسخگوی شما خواهند بود.\n\n"
                    "همچنین می‌توانید از منوی زیر برای مشاهده محصولات یا پیگیری سفارش استفاده نمایید:"
                )
                reply_markup = cls.build_main_menu_keyboard(workspace)

        # --- J) Default intelligent conversational reply ---
        else:
            action_type = "conversational_auto_reply"
            reply_text = (
                f"سلام {full_name} عزیز! 🌸\n"
                "پیام شما دریافت شد. همکاران ما به زودی پاسخگوی شما خواهند بود.\n\n"
                "همچنین می‌توانید از منوی زیر برای مشاهده محصولات یا پیگیری سفارش استفاده نمایید:"
            )
            reply_markup = cls.build_main_menu_keyboard(workspace)

        # 5. Dispatch real message back via Telegram API if bot_token is configured
        sent_response = None
        if bot_token and reply_text:
            sent_response = await cls.send_message(
                bot_token=bot_token,
                chat_id=chat_id,
                text=reply_text,
                reply_markup=reply_markup,
                api_base_url=api_base_url,
                proxy_url=proxy_url,
            )

        # 6. Log Activity
        await ActivityService.log(
            workspace_id=workspace.id,
            action="telegram_interaction",
            entity_type="conversation",
            entity_id=conv.id,
            description=f"تعامل تلگرام از طرف @{username or full_name} ({action_type})",
            db=db,
        )

        return {
            "success": True,
            "source": source,
            "chat_id": chat_id,
            "customer_id": customer.id,
            "conversation_id": conv.id,
            "action_type": action_type,
            "reply_text": reply_text,
            "reply_markup": reply_markup,
            "telegram_sent": sent_response.get("success") if sent_response else False,
        }


class TelegramUserbotService:
    """
    Production-ready Service for Telegram Userbot (personal assistant account) integration
    via official Telegram MTProto API using Telethon.

    Provides:
    1. Real phone number validation and code dispatch via Telegram MTProto.
    2. Real code validation and session authorization.
    3. Direct StringSession import (Login without entering phone or API_ID/HASH).
    4. Full Two-Factor Authentication (2FA) support.
    5. Safe session storage in database and re-verification on demand.
    6. Clean disconnect and remote session logout.
    7. Incoming DM sync into CommerceFlow unified inbox.
    """

    # Official Telegram Desktop client credentials recognized natively by Telegram MTProto servers
    DEFAULT_API_ID = 2040
    DEFAULT_API_HASH = "b18441a1bcdf3ed7f6c10d759ab368b0"

    @classmethod
    def resolve_credentials(
        cls,
        workspace: Optional[Workspace] = None,
        custom_api_id: Optional[int] = None,
        custom_api_hash: Optional[str] = None,
    ) -> Tuple[int, str]:
        """
        Resolves Telegram MTProto API_ID and API_HASH:
        1. Custom passed values
        2. Workspace settings
        3. Server environment variables (settings.TELEGRAM_API_ID / TELEGRAM_API_HASH)
        4. Official Telegram standard desktop client default credentials
        """
        api_id = custom_api_id
        api_hash = custom_api_hash

        if workspace and workspace.settings:
            tg_cfg = workspace.settings.get("telegram", {})
            if not api_id and tg_cfg.get("userbot_api_id"):
                try:
                    api_id = int(tg_cfg.get("userbot_api_id"))
                except (ValueError, TypeError):
                    pass
            if not api_hash and tg_cfg.get("userbot_api_hash"):
                api_hash = str(tg_cfg.get("userbot_api_hash")).strip()

        if not api_id and settings.TELEGRAM_API_ID:
            try:
                api_id = int(settings.TELEGRAM_API_ID)
            except (ValueError, TypeError):
                pass

        if not api_hash and settings.TELEGRAM_API_HASH:
            api_hash = str(settings.TELEGRAM_API_HASH).strip()

        # Fallback to official Telegram standard client credentials so user never gets blocked
        if not api_id:
            api_id = cls.DEFAULT_API_ID
        if not api_hash:
            api_hash = cls.DEFAULT_API_HASH

        return int(api_id), str(api_hash)


    @classmethod
    async def send_login_code(
        cls,
        workspace: Workspace,
        phone: str,
        api_id: Optional[int] = None,
        api_hash: Optional[str] = None,
        db: Optional[AsyncSession] = None,
    ) -> Dict[str, Any]:
        """
        Sends a real login confirmation code to the phone number using Telegram MTProto API.
        Does NOT fake success. If Telegram rejects the request or credentials are missing,
        returns an exact, descriptive error.
        """
        clean_phone = phone.strip().replace(" ", "").replace("-", "")
        if not clean_phone.startswith("+"):
            clean_phone = f"+{clean_phone}"

        phone_regex = re.compile(r"^\+[1-9]\d{6,14}$")
        if not phone_regex.match(clean_phone):
            return {
                "success": False,
                "error": "فرمت شماره تلفن نامعتبر است. لطفاً شماره را با کد کشور وارد کنید (مثال: +989123456789).",
            }

        resolved_api_id, resolved_api_hash = cls.resolve_credentials(
            workspace=workspace,
            custom_api_id=api_id,
            custom_api_hash=api_hash,
        )

        if not resolved_api_id or not resolved_api_hash:
            return {
                "success": False,
                "error": "کلیدهای API تلگرام (API_ID و API_HASH) تنظیم نشده‌اند. لطفاً این مقادیر را از my.telegram.org دریافت کرده و در فیلدهای مربوطه یا فایل .env سرور وارد نمایید.",
                "missing_credentials": True,
            }

        client = TelegramClient(StringSession(), resolved_api_id, resolved_api_hash)
        try:
            await client.connect()
            sent_code = await client.send_code_request(clean_phone)
            phone_code_hash = sent_code.phone_code_hash
            temp_session_str = client.session.save()

            # Save handshake state in workspace settings
            settings_dict = dict(workspace.settings or {})
            tg_cfg = dict(settings_dict.get("telegram", {}))
            tg_cfg["userbot_phone"] = clean_phone
            tg_cfg["userbot_api_id"] = resolved_api_id
            tg_cfg["userbot_api_hash"] = resolved_api_hash
            tg_cfg["userbot_temp_session"] = temp_session_str
            tg_cfg["userbot_phone_code_hash"] = phone_code_hash
            tg_cfg["userbot_status"] = "waiting_code"
            settings_dict["telegram"] = tg_cfg
            workspace.settings = settings_dict

            if db:
                db.add(workspace)
                await db.commit()

            return {
                "success": True,
                "phone": clean_phone,
                "phone_code_hash": phone_code_hash,
                "message": f"کد ورود تلگرام با موفقیت به شماره {clean_phone} ارسال شد. لطفاً کد دریافتی را وارد کنید.",
            }
        except PhoneNumberInvalidError:
            return {"success": False, "error": "این شماره تلفن در تلگرام نامعتبر است."}
        except PhoneNumberBannedError:
            return {"success": False, "error": "این شماره تلفن توسط تلگرام مسدود (Ban) شده است."}
        except ApiIdInvalidError:
            return {"success": False, "error": "ترکیب API_ID و API_HASH وارد شده در تلگرام نامعتبر است. لطفاً از my.telegram.org مجدداً بررسی کنید."}
        except FloodWaitError as e:
            return {"success": False, "error": f"درخواست‌های مکرر به تلگرام. تلگرام حساب را موقتاً محدود کرده است. لطفاً {e.seconds} ثانیه دیگر مجدداً تلاش نمایید."}
        except RPCError as e:
            return {"success": False, "error": f"خطای سرور تلگرام: {str(e)}"}
        except Exception as e:
            logger.error(f"Error in send_login_code: {e}", exc_info=True)
            return {"success": False, "error": f"خطا در برقراری ارتباط با سرورهای تلگرام: {str(e)}"}
        finally:
            try:
                await client.disconnect()
            except Exception:
                pass

    @classmethod
    async def verify_login_code(
        cls,
        workspace: Workspace,
        phone: str,
        code: Optional[str] = None,
        phone_code_hash: Optional[str] = None,
        password: Optional[str] = None,
        api_id: Optional[int] = None,
        api_hash: Optional[str] = None,
        db: Optional[AsyncSession] = None,
    ) -> Dict[str, Any]:
        """
        Validates login code or 2FA password against Telegram MTProto servers.
        Only saves session and marks connected upon genuine Telegram authorization.
        """
        settings_dict = dict(workspace.settings or {})
        tg_cfg = dict(settings_dict.get("telegram", {}))

        resolved_api_id, resolved_api_hash = cls.resolve_credentials(
            workspace=workspace,
            custom_api_id=api_id,
            custom_api_hash=api_hash,
        )

        if not resolved_api_id or not resolved_api_hash:
            return {
                "success": False,
                "error": "اطلاعات API_ID یا API_HASH یافت نشد. لطفاً مجدداً بررسی نمایید.",
            }

        temp_session = tg_cfg.get("userbot_temp_session")
        if not temp_session:
            return {
                "success": False,
                "error": "نشست ارسال کد منقضی شده یا وجود ندارد. لطفاً ابتدا روی «دریافت کد تایید از تلگرام» کلیک کنید.",
            }

        resolved_hash = phone_code_hash or tg_cfg.get("userbot_phone_code_hash")
        clean_phone = phone.strip().replace(" ", "").replace("-", "")
        if not clean_phone.startswith("+"):
            clean_phone = f"+{clean_phone}"

        client = TelegramClient(StringSession(temp_session), resolved_api_id, resolved_api_hash)
        try:
            await client.connect()

            # Case 1: Submitting 2FA password
            if password:
                try:
                    await client.sign_in(password=password)
                except PasswordHashInvalidError:
                    return {"success": False, "error": "رمز عبور تایید دو مرحله‌ای (2FA) اشتباه است."}
                except FloodWaitError as e:
                    return {"success": False, "error": f"تلاش‌های مکرر برای ورود. لطفاً {e.seconds} ثانیه بعد تلاش کنید."}
                except Exception as e:
                    return {"success": False, "error": f"خطا در تایید رمز دومرحله‌ای: {str(e)}"}

            # Case 2: Submitting SMS / Telegram OTP code
            else:
                clean_code = (code or "").strip()
                if not clean_code:
                    return {"success": False, "error": "کد تایید نمی‌تواند خالی باشد."}
                if not resolved_hash:
                    return {"success": False, "error": "شناسه تایید کد (phone_code_hash) یافت نشد. لطفاً مجدداً کد دریافت کنید."}

                try:
                    await client.sign_in(phone=clean_phone, code=clean_code, phone_code_hash=resolved_hash)
                except SessionPasswordNeededError:
                    # Account requires 2FA
                    updated_session = client.session.save()
                    tg_cfg["userbot_temp_session"] = updated_session
                    tg_cfg["userbot_status"] = "waiting_2fa"
                    settings_dict["telegram"] = tg_cfg
                    workspace.settings = settings_dict
                    if db:
                        db.add(workspace)
                        await db.commit()
                    return {
                        "success": False,
                        "needs_2fa": True,
                        "message": "این حساب دارای رمز عبور دو مرحله‌ای (2FA) است. لطفاً رمز عبور را وارد فرمایید.",
                    }
                except PhoneCodeInvalidError:
                    return {"success": False, "error": "کد تایید وارد شده اشتباه است. لطفاً کد صحیح را از تلگرام وارد کنید."}
                except PhoneCodeExpiredError:
                    return {"success": False, "error": "کد تایید منقضی شده است. لطفاً مجدداً درخواست ارسال کد دهید."}
                except FloodWaitError as e:
                    return {"success": False, "error": f"تلاش‌های مکرر. تلگرام موقتاً درخواست را محدود کرده است ({e.seconds} ثانیه)."}
                except Exception as e:
                    return {"success": False, "error": f"خطا در اعتبارسنجی کد تلگرام: {str(e)}"}

            # Check authorization state
            is_auth = await client.is_user_authorized()
            if not is_auth:
                return {"success": False, "error": "احراز هویت از سوی تلگرام تایید نشد."}

            me = await client.get_me()
            final_session_str = client.session.save()

            # Save authenticated session to database
            tg_cfg["userbot_connected"] = True
            tg_cfg["userbot_enabled"] = True
            tg_cfg["userbot_status"] = "connected"
            tg_cfg["userbot_phone"] = me.phone or clean_phone
            tg_cfg["userbot_user_id"] = me.id
            tg_cfg["userbot_username"] = me.username or ""
            tg_cfg["userbot_first_name"] = me.first_name or ""
            tg_cfg["userbot_session"] = final_session_str
            # Clear temporary handshake data
            tg_cfg.pop("userbot_temp_session", None)
            tg_cfg.pop("userbot_phone_code_hash", None)

            settings_dict["telegram"] = tg_cfg
            workspace.settings = settings_dict

            if db:
                db.add(workspace)
                await db.commit()

            return {
                "success": True,
                "user": {
                    "id": me.id,
                    "username": me.username,
                    "first_name": me.first_name,
                    "phone": me.phone or clean_phone,
                },
                "message": f"اکانت تلگرام @{me.username or me.first_name or me.phone} با موفقیت تایید و متصل شد.",
            }
        except Exception as e:
            logger.error(f"Error in verify_login_code: {e}", exc_info=True)
            return {"success": False, "error": f"خطای ناشناخته در اتصال به تلگرام: {str(e)}"}
        finally:
            try:
                await client.disconnect()
            except Exception:
                pass

    @classmethod
    async def connect_session(
        cls,
        workspace: Workspace,
        session_string: str,
        api_id: Optional[int] = None,
        api_hash: Optional[str] = None,
        db: Optional[AsyncSession] = None,
    ) -> Dict[str, Any]:
        """
        Directly connects and authorizes a Userbot using an existing Telegram StringSession.
        Does not require phone number or OTP code handshake.
        Validates the session directly against Telegram servers via MTProto and saves authorized session.
        """
        clean_session = session_string.strip()
        if not clean_session:
            return {"success": False, "error": "رشته سشن (StringSession) نمی‌تواند خالی باشد."}

        resolved_api_id, resolved_api_hash = cls.resolve_credentials(
            workspace=workspace,
            custom_api_id=api_id,
            custom_api_hash=api_hash,
        )

        try:
            session_obj = StringSession(clean_session)
            client = TelegramClient(session_obj, resolved_api_id, resolved_api_hash)
        except Exception:
            return {
                "success": False,
                "error": "فرمت رشته سشن وارد شده نامعتبر است. لطفاً رشته سشن معتبر را وارد کنید.",
            }

        try:
            await client.connect()

            if not await client.is_user_authorized():
                return {
                    "success": False,
                    "error": "رشته سشن وارد شده نامعتبر، منقضی شده یا از سمت تلگرام خاتمه یافته است.",
                }

            me = await client.get_me()
            final_session_str = client.session.save()

            settings_dict = dict(workspace.settings or {})
            tg_cfg = dict(settings_dict.get("telegram", {}))
            tg_cfg["userbot_connected"] = True
            tg_cfg["userbot_enabled"] = True
            tg_cfg["userbot_status"] = "connected"
            tg_cfg["userbot_phone"] = me.phone or ""
            tg_cfg["userbot_user_id"] = me.id
            tg_cfg["userbot_username"] = me.username or ""
            tg_cfg["userbot_first_name"] = me.first_name or ""
            tg_cfg["userbot_session"] = final_session_str
            tg_cfg["userbot_api_id"] = resolved_api_id
            tg_cfg["userbot_api_hash"] = resolved_api_hash
            tg_cfg.pop("userbot_temp_session", None)
            tg_cfg.pop("userbot_phone_code_hash", None)

            settings_dict["telegram"] = tg_cfg
            workspace.settings = settings_dict

            if db:
                db.add(workspace)
                await db.commit()

            return {
                "success": True,
                "user": {
                    "id": me.id,
                    "username": me.username,
                    "first_name": me.first_name,
                    "phone": me.phone,
                },
                "message": f"اکانت تلگرام @{me.username or me.first_name or me.phone} از طریق رشته سشن با موفقیت متصل گردید.",
            }
        except RPCError as e:
            return {"success": False, "error": f"خطای سرور تلگرام در اتصال سشن: {str(e)}"}
        except Exception as e:
            logger.error(f"Error in connect_session: {e}", exc_info=True)
            return {"success": False, "error": f"خطا در اعتبارسنجی رشته سشن با تلگرام: {str(e)}"}
        finally:
            try:
                await client.disconnect()
            except Exception:
                pass

    @classmethod
    async def get_connection_status(
        cls,
        workspace: Workspace,
        db: Optional[AsyncSession] = None,
    ) -> Dict[str, Any]:
        """
        Re-validates active session against Telegram servers to verify account is still authorized.
        """
        settings_dict = dict(workspace.settings or {})
        tg_cfg = dict(settings_dict.get("telegram", {}))
        session_str = tg_cfg.get("userbot_session")

        if not session_str:
            return {
                "connected": False,
                "status": "disconnected",
                "message": "اکانت شخصی متصل نیست.",
            }

        resolved_api_id, resolved_api_hash = cls.resolve_credentials(workspace=workspace)
        if not resolved_api_id or not resolved_api_hash:
            return {
                "connected": False,
                "status": "error",
                "message": "کلیدهای API_ID یا API_HASH یافت نشد.",
            }

        client = TelegramClient(StringSession(session_str), resolved_api_id, resolved_api_hash)
        try:
            await client.connect()
            if await client.is_user_authorized():
                me = await client.get_me()
                return {
                    "connected": True,
                    "status": "connected",
                    "user": {
                        "id": me.id,
                        "username": me.username,
                        "first_name": me.first_name,
                        "phone": me.phone,
                    },
                }
            else:
                # Session was terminated remotely in Telegram
                tg_cfg["userbot_connected"] = False
                tg_cfg["userbot_status"] = "revoked"
                settings_dict["telegram"] = tg_cfg
                workspace.settings = settings_dict
                if db:
                    db.add(workspace)
                    await db.commit()
                return {
                    "connected": False,
                    "status": "revoked",
                    "error": "نشست اکانت از سوی تلگرام خاتمه یافته یا لغو شده است.",
                }
        except Exception as e:
            logger.warning(f"Error checking userbot status: {e}")
            return {
                "connected": tg_cfg.get("userbot_connected", False),
                "status": "unknown",
                "error": str(e),
            }
        finally:
            try:
                await client.disconnect()
            except Exception:
                pass

    @classmethod
    async def disconnect_userbot(
        cls,
        workspace: Workspace,
        db: Optional[AsyncSession] = None,
    ) -> Dict[str, Any]:
        """
        Logs out and revokes the Telegram MTProto session and wipes credentials from DB.
        """
        settings_dict = dict(workspace.settings or {})
        tg_cfg = dict(settings_dict.get("telegram", {}))
        session_str = tg_cfg.get("userbot_session")

        resolved_api_id, resolved_api_hash = cls.resolve_credentials(workspace=workspace)
        if session_str and resolved_api_id and resolved_api_hash:
            client = TelegramClient(StringSession(session_str), resolved_api_id, resolved_api_hash)
            try:
                await client.connect()
                if await client.is_user_authorized():
                    await client.log_out()
                await client.disconnect()
            except Exception as e:
                logger.warning(f"Error during client.log_out(): {e}")

        # Wipe session from database
        tg_cfg["userbot_connected"] = False
        tg_cfg["userbot_session"] = ""
        tg_cfg["userbot_temp_session"] = ""
        tg_cfg["userbot_phone_code_hash"] = ""
        tg_cfg["userbot_status"] = "disconnected"
        settings_dict["telegram"] = tg_cfg
        workspace.settings = settings_dict

        if db:
            db.add(workspace)
            await db.commit()

        return {"success": True, "message": "اتصال اکانت شخصی تلگرام با موفقیت لغو و نشست حذف گردید."}

    @classmethod
    async def process_userbot_message(
        cls,
        data: Dict[str, Any],
        workspace: Workspace,
        db: AsyncSession,
        source: str = "userbot_hook",
    ) -> Dict[str, Any]:
        """
        Receives personal account DM and links to Conversation (channel='telegram_userbot')
        """
        sender_phone = data.get("phone", "")
        sender_username = data.get("username", "")
        sender_id = str(data.get("user_id", ""))
        message_text = data.get("text", "")
        full_name = data.get("full_name") or (f"@{sender_username}" if sender_username else "مشتری شخصی تلگرام")

        now = datetime.now(timezone.utc)

        # 1. Customer
        cust_res = await db.execute(
            select(Customer).where(
                Customer.workspace_id == workspace.id,
                or_(
                    Customer.telegram_chat_id == sender_id,
                    Customer.telegram_username == sender_username if sender_username else False,
                    Customer.phone == sender_phone if sender_phone else False,
                )
            )
        )
        customer = cust_res.scalar_one_or_none()

        if not customer:
            customer = Customer(
                workspace_id=workspace.id,
                full_name=full_name,
                phone=sender_phone or None,
                telegram_username=sender_username or None,
                telegram_chat_id=sender_id or None,
                status="New",
                first_contact=now,
                last_contact=now,
            )
            db.add(customer)
            await db.flush()
        else:
            customer.last_contact = now
            if sender_username:
                customer.telegram_username = sender_username
            db.add(customer)

        # 2. Conversation
        conv_res = await db.execute(
            select(Conversation).where(
                Conversation.workspace_id == workspace.id,
                Conversation.customer_id == customer.id,
                Conversation.channel == "telegram_userbot",
            )
        )
        conv = conv_res.scalar_one_or_none()

        if not conv:
            conv = Conversation(
                workspace_id=workspace.id,
                customer_id=customer.id,
                channel="telegram_userbot",
                telegram_chat_id=sender_id,
                status="open",
                priority="normal",
                unread_count=1,
                last_message_at=now,
            )
            db.add(conv)
            await db.flush()
        else:
            conv.last_message_at = now
            conv.unread_count = (conv.unread_count or 0) + 1
            db.add(conv)

        # 3. Message
        msg = Message(
            conversation_id=conv.id,
            workspace_id=workspace.id,
            sender_type="customer",
            content=message_text,
            message_type="text",
            is_read=False,
            sent_at=now,
        )
        db.add(msg)
        await db.commit()

        tg_cfg = workspace.telegram_config
        auto_reply_sent = False
        reply_text = ""

        if tg_cfg.get("userbot_auto_reply"):
            reply_text = tg_cfg.get("userbot_welcome_message", "سلام! پیام شما دریافت شد. در اسرع وقت پاسخ می‌دهیم.")
            auto_reply_sent = True

        return {
            "success": True,
            "channel": "telegram_userbot",
            "conversation_id": conv.id,
            "customer_id": customer.id,
            "auto_reply_sent": auto_reply_sent,
            "reply_text": reply_text,
        }

    @classmethod
    async def send_userbot_message(
        cls,
        workspace: Workspace,
        recipient: str,
        text: str,
    ) -> Dict[str, Any]:
        """
        Dispatches a message from the connected userbot account via Telethon MTProto.
        """
        settings_dict = dict(workspace.settings or {})
        tg_cfg = dict(settings_dict.get("telegram", {}))
        session_str = tg_cfg.get("userbot_session")

        if not session_str:
            return {"success": False, "error": "اکانت شخصی متصل نیست."}

        resolved_api_id, resolved_api_hash = cls.resolve_credentials(workspace=workspace)
        if not resolved_api_id or not resolved_api_hash:
            return {"success": False, "error": "تنظیمات API تلگرام یافت نشد."}

        client = TelegramClient(StringSession(session_str), resolved_api_id, resolved_api_hash)
        try:
            await client.connect()
            if not await client.is_user_authorized():
                return {"success": False, "error": "نشست اکانت منقضی شده است."}
            msg = await client.send_message(recipient, text)
            return {
                "success": True,
                "message_id": msg.id,
                "recipient": recipient,
                "message": "پیام از طریق اکانت شخصی تلگرام ارسال شد.",
            }
        except Exception as e:
            logger.error(f"Error sending userbot message: {e}")
            return {"success": False, "error": f"خطا در ارسال پیام: {str(e)}"}
        finally:
            try:
                await client.disconnect()
            except Exception:
                pass
