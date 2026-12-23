from typing import Optional, Dict, Any
from datetime import datetime
from fastapi import APIRouter, Request, Response, HTTPException, Query, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_workspace, get_current_user
from app.models.workspace import Workspace
from app.models.user import User
from app.models.product import Product
from app.services.instagram_service import InstagramService, DEFAULT_VERIFY_TOKEN

router = APIRouter(prefix="/integrations", tags=["integrations"])


class SimulateCommentRequest(BaseModel):
    username: str = "customer_demo"
    comment_text: str = "سلام قیمت این کار چنده؟"
    post_title: str = "پست جدید آنلاین‌شاپ"


@router.get("/instagram/webhook")
async def verify_instagram_webhook(
    hub_mode: Optional[str] = Query(None, alias="hub.mode"),
    hub_verify_token: Optional[str] = Query(None, alias="hub.verify_token"),
    hub_challenge: Optional[str] = Query(None, alias="hub.challenge"),
):
    """Meta / Instagram Graph API webhook challenge handshake."""
    challenge = InstagramService.verify_handshake(hub_mode, hub_verify_token, hub_challenge)
    if challenge is not None:
        return Response(content=challenge, media_type="text/plain")
    raise HTTPException(status_code=403, detail="Verification token mismatch")


@router.post("/instagram/webhook")
async def receive_instagram_webhook(payload: Dict[str, Any], db: AsyncSession = Depends(get_db)):
    """Receives live Instagram Webhook events (DMs, comments) and routes to store automations."""
    entries = payload.get("entry", [])
    processed_count = 0

    # Route by account id or find active workspace
    for entry in entries:
        account_id = entry.get("id")
        workspace = None
        if account_id:
            res = await db.execute(
                select(Workspace).where(Workspace.is_active == True)
            )
            all_ws = res.scalars().all()
            for ws in all_ws:
                cfg = (ws.settings or {}).get("instagram", {})
                if cfg.get("instagram_account_id") == account_id or ws.instagram_username:
                    workspace = ws
                    break
        
        if not workspace:
            res = await db.execute(select(Workspace).where(Workspace.is_active == True).limit(1))
            workspace = res.scalar_one_or_none()

        if workspace:
            changes = entry.get("changes", [])
            for ch in changes:
                if ch.get("field") == "comments":
                    val = ch.get("value", {})
                    await InstagramService.process_comment_event(
                        workspace=workspace,
                        username=val.get("from", {}).get("username", "instagram_user"),
                        comment_text=val.get("text", ""),
                        post_title=val.get("media", {}).get("caption", "پست اینستاگرام"),
                        db=db,
                        source="webhook",
                        instagram_comment_id=val.get("id"),
                        instagram_media_id=val.get("media", {}).get("id"),
                    )
                    processed_count += 1

    return {"status": "received", "events_processed": processed_count}


@router.post("/instagram/simulate-event")
async def simulate_instagram_event(
    body: SimulateCommentRequest,
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Simulates an incoming Instagram comment for the current store.
    Evaluates rules and returns the exact automated action taken.
    """
    result = await InstagramService.process_comment_event(
        workspace=workspace,
        username=body.username,
        comment_text=body.comment_text,
        post_title=body.post_title,
        db=db,
        source="simulation",
    )
    return result


# ==========================================
# TELEGRAM INTEGRATION (BOT & USERBOT)
# ==========================================
from app.services.telegram_service import TelegramBotService, TelegramUserbotService


class TelegramConfigUpdate(BaseModel):
    server_location: Optional[str] = "foreign"  # "foreign" (مستقیم هاست اروپا) | "iran_tunnel" (هاست ایران + تانل به اروپا)
    api_base_url: Optional[str] = None  # آدرس تانل سرور اروپا، مثلا https://europe-tg.myshop.com
    bot_enabled: bool = False
    bot_token: Optional[str] = None
    bot_username: Optional[str] = None
    bot_title: Optional[str] = None
    welcome_message: Optional[str] = None
    catalog_enabled: bool = True
    tracking_enabled: bool = True
    userbot_enabled: bool = False
    userbot_phone: Optional[str] = None
    userbot_auto_reply: bool = True
    userbot_welcome_message: Optional[str] = None
    proxy_url: Optional[str] = None
    bypass_filter: bool = True
    # Expanded Channel, Alerts & FAQ Config
    channel_id: Optional[str] = None
    channel_auto_post: bool = False
    admin_chat_id: Optional[str] = None
    notify_admin_new_order: bool = True
    notify_admin_receipt: bool = True
    notify_admin_support: bool = True
    faq_shipping: Optional[str] = None
    faq_returns: Optional[str] = None
    faq_sizes: Optional[str] = None
    faq_contact: Optional[str] = None
    webapp_enabled: bool = True
    webapp_url: Optional[str] = None


class PostToChannelRequest(BaseModel):
    product_id: str
    channel_id: Optional[str] = None
    custom_caption: Optional[str] = None


class BroadcastCampaignRequest(BaseModel):
    message_text: str
    photo_url: Optional[str] = None
    button_text: Optional[str] = None
    button_url: Optional[str] = None
    target_filter: Optional[str] = "all"  # all, with_orders, abandoned_cart


class TestAdminAlertRequest(BaseModel):
    admin_chat_id: Optional[str] = None
    message: Optional[str] = None


class DirectTelegramMessageRequest(BaseModel):
    chat_id: str
    text: str
    sender_type: Optional[str] = "bot"  # "bot" or "userbot"


class VerifyBotRequest(BaseModel):
    bot_token: str
    server_location: Optional[str] = "foreign"
    api_base_url: Optional[str] = None
    proxy_url: Optional[str] = None
    bypass_filter: bool = True
    bot_username: Optional[str] = None


class TelegramPingRequest(BaseModel):
    server_location: Optional[str] = "foreign"
    api_base_url: Optional[str] = None
    proxy_url: Optional[str] = None


class SetupWebhookRequest(BaseModel):
    webhook_url: Optional[str] = None


class SimulateTelegramEventRequest(BaseModel):
    event_type: str = "message"  # message, command_start, callback_catalog, callback_orders, callback_payment, callback_support, userbot_message
    username: str = "telegram_user"
    first_name: Optional[str] = "مشتری"
    last_name: Optional[str] = "تلگرام"
    chat_id: Optional[int] = 123456789
    text: Optional[str] = "/start"
    callback_data: Optional[str] = None


class UserbotLoginRequest(BaseModel):
    phone: str
    api_id: Optional[int] = None
    api_hash: Optional[str] = None


class UserbotVerifyRequest(BaseModel):
    phone: str
    code: Optional[str] = None
    phone_code_hash: Optional[str] = None
    password: Optional[str] = None
    api_id: Optional[int] = None
    api_hash: Optional[str] = None


class UserbotSessionConnectRequest(BaseModel):
    session_string: str
    api_id: Optional[int] = None
    api_hash: Optional[str] = None



@router.get("/telegram/config")
async def get_telegram_config(
    workspace: Workspace = Depends(get_current_workspace),
):
    """Returns Telegram bot and userbot configuration."""
    return workspace.telegram_config


@router.post("/telegram/config")
async def update_telegram_config(
    body: TelegramConfigUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Updates Telegram integration settings in workspace."""
    settings_dict = dict(workspace.settings or {})
    tg_cfg = dict(settings_dict.get("telegram", {}))

    if body.server_location is not None:
        tg_cfg["server_location"] = body.server_location
    if body.api_base_url is not None:
        tg_cfg["api_base_url"] = body.api_base_url.strip() if body.api_base_url.strip() else None
    tg_cfg["bot_enabled"] = body.bot_enabled
    if body.bot_token is not None:
        tg_cfg["bot_token"] = body.bot_token.strip()
    if body.bot_username is not None:
        tg_cfg["bot_username"] = body.bot_username.strip().replace("@", "")
    if body.bot_title is not None:
        tg_cfg["bot_title"] = body.bot_title.strip()
    if body.welcome_message is not None:
        tg_cfg["welcome_message"] = body.welcome_message
    tg_cfg["catalog_enabled"] = body.catalog_enabled
    tg_cfg["tracking_enabled"] = body.tracking_enabled
    tg_cfg["userbot_enabled"] = body.userbot_enabled
    if body.userbot_phone is not None:
        tg_cfg["userbot_phone"] = body.userbot_phone.strip()
    tg_cfg["userbot_auto_reply"] = body.userbot_auto_reply
    if body.userbot_welcome_message is not None:
        tg_cfg["userbot_welcome_message"] = body.userbot_welcome_message
    if body.proxy_url is not None:
        tg_cfg["proxy_url"] = body.proxy_url.strip()
    tg_cfg["bypass_filter"] = body.bypass_filter

    # Channel, Alerts & FAQ Config
    if body.channel_id is not None:
        tg_cfg["channel_id"] = body.channel_id.strip() if body.channel_id.strip() else None
    tg_cfg["channel_auto_post"] = body.channel_auto_post
    if body.admin_chat_id is not None:
        tg_cfg["admin_chat_id"] = body.admin_chat_id.strip() if body.admin_chat_id.strip() else None
    tg_cfg["notify_admin_new_order"] = body.notify_admin_new_order
    tg_cfg["notify_admin_receipt"] = body.notify_admin_receipt
    tg_cfg["notify_admin_support"] = body.notify_admin_support
    if body.faq_shipping is not None:
        tg_cfg["faq_shipping"] = body.faq_shipping
    if body.faq_returns is not None:
        tg_cfg["faq_returns"] = body.faq_returns
    if body.faq_sizes is not None:
        tg_cfg["faq_sizes"] = body.faq_sizes
    if body.faq_contact is not None:
        tg_cfg["faq_contact"] = body.faq_contact
    tg_cfg["webapp_enabled"] = body.webapp_enabled
    if body.webapp_url is not None:
        tg_cfg["webapp_url"] = body.webapp_url.strip() if body.webapp_url.strip() else None

    settings_dict["telegram"] = tg_cfg
    workspace.settings = settings_dict
    db.add(workspace)
    await db.commit()
    await db.refresh(workspace)

    return {
        "success": True,
        "message": "تنظیمات تلگرام با موفقیت به‌روزرسانی شد.",
        "config": workspace.telegram_config,
    }


@router.post("/telegram/ping")
async def ping_telegram_api(
    body: TelegramPingRequest,
    workspace: Workspace = Depends(get_current_workspace),
):
    """Checks connectivity to Telegram API (direct Europe or through configured Europe tunnel)."""
    tg_cfg = workspace.telegram_config
    api_base = body.api_base_url or tg_cfg.get("api_base_url")
    proxy = body.proxy_url or tg_cfg.get("proxy_url")
    return await TelegramBotService.ping_api(api_base_url=api_base, proxy_url=proxy)


@router.post("/telegram/verify-bot")
async def verify_telegram_bot(
    body: VerifyBotRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Verifies the bot token:
    - On Foreign/European server: calls Telegram directly with 0 proxy.
    - On Iranian server with Europe tunnel: calls the European reverse proxy endpoint.
    - Fallback: validates structure and enables anti-filter bypass mode.
    """
    token = body.bot_token.strip()
    result = await TelegramBotService.verify_bot_token(
        bot_token=token,
        api_base_url=body.api_base_url,
        proxy_url=body.proxy_url,
        bypass_filter=body.bypass_filter,
        preferred_username=body.bot_username,
    )

    if result.get("valid"):
        bot_info = result.get("bot_info", {})
        settings_dict = dict(workspace.settings or {})
        tg_cfg = dict(settings_dict.get("telegram", {}))
        tg_cfg["bot_token"] = token
        tg_cfg["bot_username"] = bot_info.get("username", "") or (body.bot_username or "").strip().replace("@", "")
        tg_cfg["bot_title"] = bot_info.get("first_name", "") or "ربات فروشگاه"
        tg_cfg["bot_enabled"] = True
        tg_cfg["server_location"] = body.server_location or "foreign"
        if body.api_base_url is not None:
            tg_cfg["api_base_url"] = body.api_base_url.strip() if body.api_base_url.strip() else None
        if body.proxy_url is not None:
            tg_cfg["proxy_url"] = body.proxy_url.strip()
        tg_cfg["bypass_filter"] = body.bypass_filter
        tg_cfg["connection_mode"] = result.get("connection_mode", "live")
        settings_dict["telegram"] = tg_cfg
        workspace.settings = settings_dict
        db.add(workspace)
        await db.commit()
        await db.refresh(workspace)

    return result


@router.post("/telegram/setup-webhook")
async def setup_telegram_webhook(
    body: SetupWebhookRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Registers the workspace webhook URL on Telegram API.
    """
    tg_cfg = workspace.telegram_config
    bot_token = tg_cfg.get("bot_token")
    if not bot_token:
        raise HTTPException(status_code=400, detail="ابتدا توکن ربات تلگرام را وارد کنید.")

    webhook_url = body.webhook_url
    if not webhook_url:
        webhook_url = f"https://api.commerceflow.ir/api/v1/integrations/telegram/webhook/{workspace.id}"

    proxy_url = tg_cfg.get("proxy_url")
    api_base_url = tg_cfg.get("api_base_url")
    result = await TelegramBotService.set_webhook(
        bot_token,
        webhook_url,
        api_base_url=api_base_url,
        proxy_url=proxy_url,
    )
    if result.get("success"):
        settings_dict = dict(workspace.settings or {})
        tg_cfg = dict(settings_dict.get("telegram", {}))
        tg_cfg["webhook_verified"] = True
        tg_cfg["webhook_url"] = webhook_url
        settings_dict["telegram"] = tg_cfg
        workspace.settings = settings_dict
        db.add(workspace)
        await db.commit()

    return result


@router.post("/telegram/webhook/{workspace_id}")
async def receive_telegram_webhook(
    workspace_id: str,
    update: Dict[str, Any],
    db: AsyncSession = Depends(get_db),
):
    """
    Public webhook endpoint invoked by Telegram server whenever an update occurs.
    """
    res = await db.execute(
        select(Workspace).where(Workspace.id == workspace_id, Workspace.is_active == True)
    )
    workspace = res.scalar_one_or_none()
    if not workspace:
        return {"ok": False, "error": "Workspace not found"}

    result = await TelegramBotService.process_update(
        update=update,
        workspace=workspace,
        db=db,
        source="telegram_webhook",
    )
    return {"ok": True, "result": result}


@router.post("/telegram/simulate-event")
async def simulate_telegram_event(
    body: SimulateTelegramEventRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Simulates a Telegram Bot interaction or Userbot message for immediate visual feedback in the panel.
    """
    # 1. Userbot simulation
    if body.event_type == "userbot_message":
        result = await TelegramUserbotService.process_userbot_message(
            data={
                "phone": "+989120000000",
                "username": body.username,
                "user_id": body.chat_id or 987654321,
                "text": body.text or "سلام، کارها رو کجا می‌تونم ببینم؟",
                "full_name": f"{body.first_name or ''} {body.last_name or ''}".strip(),
            },
            workspace=workspace,
            db=db,
            source="userbot_simulation",
        )
        return {
            "success": True,
            "mode": "userbot",
            "reply_text": result.get("reply_text"),
            "conversation_id": result.get("conversation_id"),
            "customer_id": result.get("customer_id"),
        }

    # 2. Telegram Bot simulation (interactive inline buttons, /start, etc.)
    update_mock: Dict[str, Any] = {}

    if body.event_type == "command_start":
        update_mock = {
            "update_id": 10001,
            "message": {
                "message_id": 501,
                "from": {
                    "id": body.chat_id or 123456789,
                    "first_name": body.first_name,
                    "last_name": body.last_name,
                    "username": body.username,
                },
                "chat": {"id": body.chat_id or 123456789, "type": "private"},
                "text": body.text or "/start",
                "date": 1700000000,
            },
        }
    elif body.event_type.startswith("callback_") or body.callback_data:
        cb_data = body.callback_data
        if not cb_data:
            mapping = {
                "callback_catalog": "tg_action:catalog:0",
                "callback_orders": "tg_action:my_orders",
                "callback_track_prompt": "tg_action:track_order_prompt",
                "callback_payment": "tg_action:payment_info",
                "callback_support": "tg_action:support",
                "callback_faq": "tg_action:faq",
                "callback_faq_shipping": "tg_action:faq:shipping",
                "callback_faq_returns": "tg_action:faq:returns",
                "callback_faq_sizes": "tg_action:faq:sizes",
                "callback_faq_contact": "tg_action:faq:contact",
            }
            cb_data = mapping.get(body.event_type, "tg_action:main_menu")

        update_mock = {
            "update_id": 10002,
            "callback_query": {
                "id": "cb_query_999",
                "from": {
                    "id": body.chat_id or 123456789,
                    "first_name": body.first_name,
                    "last_name": body.last_name,
                    "username": body.username,
                },
                "message": {
                    "message_id": 502,
                    "chat": {"id": body.chat_id or 123456789, "type": "private"},
                },
                "data": cb_data,
            },
        }
    elif body.event_type == "photo_receipt":
        update_mock = {
            "update_id": 10004,
            "message": {
                "message_id": 504,
                "from": {
                    "id": body.chat_id or 123456789,
                    "first_name": body.first_name,
                    "last_name": body.last_name,
                    "username": body.username,
                },
                "chat": {"id": body.chat_id or 123456789, "type": "private"},
                "photo": [{"file_id": "receipt_mock_file_id", "file_size": 254000}],
                "caption": body.text or "فیش واریزی سفارش کارت به کارت",
                "date": 1700000000,
            },
        }
    else:
        # Regular text message (e.g. order tracking code or keyword search)
        update_mock = {
            "update_id": 10003,
            "message": {
                "message_id": 503,
                "from": {
                    "id": body.chat_id or 123456789,
                    "first_name": body.first_name,
                    "last_name": body.last_name,
                    "username": body.username,
                },
                "chat": {"id": body.chat_id or 123456789, "type": "private"},
                "text": body.text or "سلام قیمت کارها چنده؟",
                "date": 1700000000,
            },
        }

    result = await TelegramBotService.process_update(
        update=update_mock,
        workspace=workspace,
        db=db,
        source="simulation",
    )
    return {
        "success": True,
        "mode": "bot",
        **result,
    }


@router.post("/telegram/post-channel")
async def post_product_to_channel(
    body: PostToChannelRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Publishes a formatted product card with photo, price, and buy buttons directly to the Telegram Channel.
    """
    prod_res = await db.execute(
        select(Product).where(Product.id == body.product_id, Product.workspace_id == workspace.id)
    )
    product = prod_res.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="محصول مورد نظر یافت نشد.")

    result = await TelegramBotService.post_product_to_channel(
        workspace=workspace,
        product=product,
        channel_id=body.channel_id,
        custom_caption=body.custom_caption,
        db=db,
    )
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "خطا در ارسال محصول به کانال تلگرام"))
    return result


@router.post("/telegram/broadcast")
async def broadcast_campaign(
    body: BroadcastCampaignRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Sends a marketing/promotional broadcast to all Telegram customers.
    """
    result = await TelegramBotService.broadcast_campaign(
        workspace=workspace,
        message_text=body.message_text,
        photo_url=body.photo_url,
        button_text=body.button_text,
        button_url=body.button_url,
        target_filter=body.target_filter or "all",
        db=db,
    )
    return result


@router.post("/telegram/set-commands")
async def set_telegram_commands(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Registers the official native commands menu in Telegram (/start, /catalog, /orders, /track, /card, /faq, /support).
    """
    tg_cfg = workspace.telegram_config
    bot_token = tg_cfg.get("bot_token")
    if not bot_token:
        raise HTTPException(status_code=400, detail="ابتدا توکن ربات تلگرام را تنظیم و ذخیره کنید.")

    api_base = tg_cfg.get("api_base_url")
    proxy = tg_cfg.get("proxy_url")
    result = await TelegramBotService.set_bot_commands(bot_token, api_base_url=api_base, proxy_url=proxy)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "خطا در تنظیم منوی تلگرام"))
    return result


@router.post("/telegram/test-admin-alert")
async def test_admin_alert(
    body: TestAdminAlertRequest,
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Sends a test alert to the store owner's admin Telegram chat.
    """
    tg_cfg = workspace.telegram_config
    target_chat = body.admin_chat_id or tg_cfg.get("admin_chat_id")
    if not target_chat:
        raise HTTPException(status_code=400, detail="شناسه چت یا کانال ادمین (Admin Chat ID) تنظیم نشده است.")

    result = await TelegramBotService.notify_admin(
        workspace=workspace,
        event_type="test_alert",
        title="تست ارتباط سامانه اعلان‌های تلگرام CommerceFlow",
        details={
            "فروشگاه": workspace.name,
            "زمان ارسال": datetime.now().strftime("%Y/%m/%d %H:%M:%S"),
            "پیام": body.message or "این یک پیام آزمایشی جهت تایید دریافت اعلان‌های سفارشات، فیش‌ها و پشتیبانی است.",
        },
        inline_buttons=[
            {"text": "📊 ورود به پنل مدیریت", "url": "https://commerceflow.ir/dashboard"}
        ]
    )
    if not result.get("success"):
        return {
            "success": False,
            "target_chat": target_chat,
            "error": result.get("error", "عدم امکان ارسال پیام به سرور تلگرام"),
            "message": f"خطا در ارسال پیام هشدار به ادمین: {result.get('error', 'عدم دسترسی به تلگرام')}",
        }
    return {"success": True, "target_chat": target_chat, "message": "پیام هشدار تستی با موفقیت به ادمین تلگرام ارسال شد."}


@router.post("/telegram/send-direct-message")
async def send_direct_message(
    body: DirectTelegramMessageRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Dispatches a direct message to a customer from either the bot or userbot.
    """
    tg_cfg = workspace.telegram_config
    if body.sender_type == "userbot":
        return await TelegramUserbotService.send_userbot_message(
            workspace=workspace,
            recipient=body.chat_id,
            text=body.text,
        )
    else:
        bot_token = tg_cfg.get("bot_token")
        if not bot_token:
            raise HTTPException(status_code=400, detail="توکن ربات تلگرام تنظیم نشده است.")
        api_base = tg_cfg.get("api_base_url")
        proxy = tg_cfg.get("proxy_url")
        res = await TelegramBotService.send_message(
            bot_token=bot_token,
            chat_id=body.chat_id,
            text=body.text,
            api_base_url=api_base,
            proxy_url=proxy,
        )
        if not res.get("success"):
            raise HTTPException(status_code=400, detail=res.get("error", "خطا در ارسال پیام مستقیم"))
        return res


@router.post("/telegram/userbot/login")
@router.post("/telegram/userbot/send-code")
async def userbot_send_code(
    body: UserbotLoginRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Sends a genuine Telegram MTProto OTP verification code to the given phone number.
    Does NOT fake success. Returns real response from Telegram MTProto servers.
    """
    result = await TelegramUserbotService.send_login_code(
        workspace=workspace,
        phone=body.phone,
        api_id=body.api_id,
        api_hash=body.api_hash,
        db=db,
    )
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "خطا در ارسال کد تلگرام"))
    return result


@router.post("/telegram/userbot/verify")
@router.post("/telegram/userbot/verify-code")
async def userbot_verify_code(
    body: UserbotVerifyRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Validates OTP code or 2FA password against Telegram MTProto servers.
    Only authenticates on genuine Telegram authorization.
    """
    result = await TelegramUserbotService.verify_login_code(
        workspace=workspace,
        phone=body.phone,
        code=body.code,
        phone_code_hash=body.phone_code_hash,
        password=body.password,
        api_id=body.api_id,
        api_hash=body.api_hash,
        db=db,
    )
    if not result.get("success") and not result.get("needs_2fa"):
        raise HTTPException(status_code=400, detail=result.get("error", "کد وارد شده نامعتبر است."))
    return result


@router.post("/telegram/userbot/connect-session")
async def userbot_connect_session(
    body: UserbotSessionConnectRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Directly connects a Userbot via Telegram StringSession without needing phone or SMS verification.
    """
    result = await TelegramUserbotService.connect_session(
        workspace=workspace,
        session_string=body.session_string,
        api_id=body.api_id,
        api_hash=body.api_hash,
        db=db,
    )
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "رشته سشن نامعتبر است."))
    return result


@router.get("/telegram/userbot/status")
async def userbot_get_status(

    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Re-validates the saved session directly with Telegram servers.
    """
    return await TelegramUserbotService.get_connection_status(workspace=workspace, db=db)


@router.post("/telegram/userbot/disconnect")
async def userbot_disconnect(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Revokes the Telegram session remotely and cleans credentials from DB.
    """
    return await TelegramUserbotService.disconnect_userbot(workspace=workspace, db=db)

