from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.workspace import Workspace, TeamMember
from app.models.user import User

router = APIRouter(prefix="/settings", tags=["settings"])


from app.services.instagram_api_client import InstagramApiClient
from app.services.instagram_service import InstagramService, DEFAULT_VERIFY_TOKEN
from app.services.instagram_direct_service import InstagramDirectService


class WorkspaceUpdate(BaseModel):
    name: str
    phone: Optional[str] = None
    currency: Optional[str] = "تومان"


class InstagramUpdate(BaseModel):
    username: str
    auto_reply_comments: bool = True
    auto_order_link: bool = True
    delay_seconds: int = 2
    access_token: Optional[str] = None
    instagram_account_id: Optional[str] = None
    facebook_page_id: Optional[str] = None
    webhook_verify_token: Optional[str] = DEFAULT_VERIFY_TOKEN
    connection_method: Optional[str] = None
    direct_session_id: Optional[str] = None


class VerifyTokenRequest(BaseModel):
    access_token: str
    instagram_account_id: Optional[str] = None


class DirectLoginRequest(BaseModel):
    username: str
    password: Optional[str] = None
    session_id: Optional[str] = None


class TeamInvite(BaseModel):
    email: str
    full_name: str
    role: str = "sales"


@router.get("")
async def get_settings(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    # Fetch team members
    members_res = await db.execute(
        select(TeamMember, User)
        .join(User, TeamMember.user_id == User.id)
        .where(TeamMember.workspace_id == workspace.id)
    )
    members = []
    for tm, u in members_res.all():
        members.append({
            "id": tm.id,
            "user_id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "phone": u.phone,
            "role": tm.role,
            "is_active": tm.is_active,
        })

    cfg = workspace.instagram_config

    return {
        "workspace": {
            "id": workspace.id,
            "name": workspace.name,
            "slug": workspace.slug,
            "plan": workspace.plan,
            "instagram_connected": workspace.instagram_connected,
            "instagram_username": workspace.instagram_username or cfg.get("username", ""),
            "instagram_config": cfg,
            "webhook_url": "/api/v1/integrations/instagram/webhook",
            "webhook_verify_token": cfg.get("webhook_verify_token", DEFAULT_VERIFY_TOKEN),
        },
        "team": members,
    }


@router.put("/workspace")
async def update_workspace(
    body: WorkspaceUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    workspace.name = body.name.strip()
    db.add(workspace)
    await db.commit()
    return {"status": "ok", "name": workspace.name}


@router.put("/instagram")
async def update_instagram_settings(
    body: InstagramUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    clean_username = body.username.replace("@", "").strip()
    workspace.instagram_username = clean_username

    settings_dict = dict(workspace.settings or {})
    ig_settings = dict(settings_dict.get("instagram", {}))
    
    ig_settings.update({
        "username": clean_username,
        "auto_reply_comments": body.auto_reply_comments,
        "auto_order_link": body.auto_order_link,
        "delay_seconds": body.delay_seconds,
        "connected": workspace.instagram_connected,
        "webhook_verify_token": body.webhook_verify_token or DEFAULT_VERIFY_TOKEN,
    })
    
    if body.access_token is not None:
        ig_settings["access_token"] = body.access_token.strip()
    if body.instagram_account_id is not None:
        ig_settings["instagram_account_id"] = body.instagram_account_id.strip()
    if body.facebook_page_id is not None:
        ig_settings["facebook_page_id"] = body.facebook_page_id.strip()

    settings_dict["instagram"] = ig_settings
    workspace.settings = settings_dict

    db.add(workspace)
    await db.commit()
    return {"status": "ok", "instagram": workspace.instagram_config}


@router.post("/instagram/verify-token")
async def verify_instagram_token(
    body: VerifyTokenRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """
    Verifies the Meta Access Token against Meta Graph API and detects connected Instagram accounts.
    """
    if not body.access_token or not body.access_token.strip():
        raise HTTPException(status_code=400, detail="توکن دسترسی را وارد کنید.")

    res = await InstagramApiClient.verify_token(body.access_token.strip())
    if not res.get("is_valid"):
        raise HTTPException(
            status_code=400,
            detail=res.get("error") or "توکن نامعتبر است یا منقضی شده است.",
        )

    # Save token and details
    settings_dict = dict(workspace.settings or {})
    ig_cfg = dict(settings_dict.get("instagram", {}))
    ig_cfg["access_token"] = body.access_token.strip()
    ig_cfg["token_verified"] = True
    ig_cfg["token_meta"] = res.get("me")

    primary_ig = res.get("primary_instagram")
    if primary_ig:
        ig_cfg["instagram_account_id"] = primary_ig.get("id")
        ig_cfg["username"] = primary_ig.get("username")
        workspace.instagram_username = primary_ig.get("username")
        ig_cfg["account_info"] = primary_ig
    elif body.instagram_account_id:
        ig_cfg["instagram_account_id"] = body.instagram_account_id.strip()

    # Automatically connect workspace
    workspace.instagram_connected = True
    ig_cfg["connected"] = True

    settings_dict["instagram"] = ig_cfg
    workspace.settings = settings_dict
    db.add(workspace)
    await db.commit()

    return {
        "status": "ok",
        "message": "✅ توکن اینستاگرام با موفقیت تأیید شد و پیج متصل گردید.",
        "primary_instagram": primary_ig,
        "instagram_accounts": res.get("instagram_accounts", []),
        "pages": res.get("pages", []),
    }


@router.post("/instagram/sync-live-comments")
async def sync_live_comments(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """
    Fetches real live comments from Instagram (via Direct Session or Meta Graph API)
    and saves them to the store database.
    """
    cfg = (workspace.settings or {}).get("instagram", {})
    method = cfg.get("connection_method")
    has_direct = bool(cfg.get("direct_session_id"))
    has_meta = bool(cfg.get("access_token"))

    if method == "direct_login" or (has_direct and not has_meta):
        res = await InstagramDirectService.fetch_media_and_comments(
            workspace=workspace,
            db=db,
            limit=20,
        )
    else:
        res = await InstagramService.sync_live_comments_from_api(
            workspace=workspace,
            db=db,
            limit=20,
        )

    if not res.get("success"):
        raise HTTPException(
            status_code=400,
            detail=res.get("error") or "خطا در همگام‌سازی کامنت‌های اینستاگرام",
        )
    return res


@router.post("/instagram/direct-login")
async def direct_instagram_login(
    body: DirectLoginRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """
    Connects to Instagram directly using Session ID or Username/Password.
    Does NOT require Facebook App or Meta Developer account.
    """
    clean_username = body.username.replace("@", "").strip()
    if not clean_username:
        raise HTTPException(status_code=400, detail="نام کاربری پیج اینستاگرام را وارد کنید.")

    result = None
    session_id = body.session_id.strip() if body.session_id else None

    if session_id:
        # Method 2A: Verify Session ID
        result = await InstagramDirectService.verify_session_id(
            username=clean_username,
            session_id=session_id,
        )
    elif body.password:
        # Method 2B: Direct Password Login
        result = await InstagramDirectService.login_with_password(
            username=clean_username,
            password=body.password,
        )
        if result.get("success"):
            session_id = result.get("session_id")
    else:
        raise HTTPException(
            status_code=400,
            detail="لطفاً رمز عبور اکانت یا کوکی Session ID را وارد کنید.",
        )

    if not result.get("success"):
        raise HTTPException(
            status_code=400,
            detail=result.get("error") or "خطا در اتصال مستقیم به اینستاگرام.",
        )

    # Save to workspace settings
    workspace.instagram_username = clean_username
    workspace.instagram_connected = True

    settings_dict = dict(workspace.settings or {})
    ig_cfg = dict(settings_dict.get("instagram", {}))
    ig_cfg.update({
        "username": clean_username,
        "connected": True,
        "connection_method": "direct_login",
        "direct_session_id": session_id,
        "direct_logged_in": True,
        "direct_account_info": {
            "pk": result.get("pk"),
            "full_name": result.get("full_name"),
            "followers_count": result.get("followers_count", 0),
            "profile_pic_url": result.get("profile_pic_url"),
        },
    })
    settings_dict["instagram"] = ig_cfg
    workspace.settings = settings_dict

    db.add(workspace)
    await db.commit()

    return {
        "status": "ok",
        "message": result.get("message") or f"✅ پیج @{clean_username} با موفقیت متصل شد.",
        "account": ig_cfg.get("direct_account_info"),
    }


@router.post("/instagram/direct-sync")
async def direct_sync_comments(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """
    Fetches real recent comments using the direct Instagram account session.
    """
    res = await InstagramDirectService.fetch_media_and_comments(
        workspace=workspace,
        db=db,
        limit=20,
    )
    if not res.get("success"):
        raise HTTPException(
            status_code=400,
            detail=res.get("error") or "خطا در همگام‌سازی مستقیم کامنت‌ها",
        )
    return res


@router.post("/instagram/toggle")
async def toggle_instagram(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    # If trying to connect, validate that a username is set
    if not workspace.instagram_connected:
        username = workspace.instagram_username or ""
        if not username.strip():
            raise HTTPException(
                status_code=400,
                detail="لطفاً ابتدا نام کاربری پیج اینستاگرام خود را وارد و ذخیره کنید.",
            )

    workspace.instagram_connected = not workspace.instagram_connected

    settings_dict = dict(workspace.settings or {})
    ig_cfg = dict(settings_dict.get("instagram", {}))
    ig_cfg["connected"] = workspace.instagram_connected
    settings_dict["instagram"] = ig_cfg
    workspace.settings = settings_dict

    db.add(workspace)
    await db.commit()

    if workspace.instagram_connected:
        return {
            "connected": True,
            "message": f"✅ پیج @{workspace.instagram_username} با موفقیت متصل شد و آماده پاسخگویی است.",
            "has_token": bool(ig_cfg.get("access_token")),
        }
    else:
        return {
            "connected": False,
            "message": "اتصال پیج قطع شد.",
        }



@router.post("/team/invite")
async def invite_team_member(
    body: TeamInvite,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    # Enforce team size limits according to plan
    from app.api.v1.billing import PLANS_CATALOG
    matching_plan = next((p for p in PLANS_CATALOG if p["id"] == (workspace.plan or "free")), PLANS_CATALOG[0])
    max_members = matching_plan.get("max_team_members", 1)

    members_res = await db.execute(
        select(TeamMember).where(TeamMember.workspace_id == workspace.id, TeamMember.is_active == True)
    )
    current_members = members_res.scalars().all()
    if len(current_members) >= max_members:
        raise HTTPException(
            status_code=403,
            detail=f"تعداد اعضای تیم برای پلن فعلی شما ({matching_plan['name']}) به سقف مجاز ({max_members} کاربر) رسیده است. لطفاً برای افزودن ادمین‌ها و اپراتورهای بیشتر، پلن را ارتقا دهید.",
        )

    # Check if user exists or create
    user_res = await db.execute(select(User).where(User.email == body.email.strip().lower()))
    target_user = user_res.scalar_one_or_none()
    if not target_user:
        from app.core.security import get_password_hash
        import uuid
        target_user = User(
            email=body.email.strip().lower(),
            full_name=body.full_name.strip(),
            password_hash=get_password_hash("Member123!"),
            is_active=True,
        )
        db.add(target_user)
        await db.flush()

    # Check if already a member
    existing_mem = await db.execute(
        select(TeamMember).where(TeamMember.workspace_id == workspace.id, TeamMember.user_id == target_user.id)
    )
    if existing_mem.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="این کاربر قبلاً به تیم اضافه شده است.")

    new_member = TeamMember(
        workspace_id=workspace.id,
        user_id=target_user.id,
        role=body.role,
        is_active=True,
    )
    db.add(new_member)
    await db.commit()

    return {
        "status": "ok",
        "message": f"کاربر {target_user.full_name} با نقش {body.role} با موفقیت به تیم اضافه شد.",
        "member_id": new_member.id,
    }


# ========================================================
# Gateways & Integrations (SMS, Gmail/SMTP, Payment Gateways)
# ========================================================

from app.services.notification_gateway_service import SMSService, EmailService, PaymentGatewayService


class GatewaysSettingsUpdate(BaseModel):
    sms: Optional[Dict[str, Any]] = None
    email: Optional[Dict[str, Any]] = None
    payment: Optional[Dict[str, Any]] = None


class TestSmsRequest(BaseModel):
    phone: str
    message: Optional[str] = "تست اتصال سامانه پیامکی کامرس‌فلو: با موفقیت انجام شد."


class TestEmailRequest(BaseModel):
    email: str


class TestPaymentRequest(BaseModel):
    amount: int = 10000


@router.get("/gateways")
async def get_gateways_settings(
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Get active configurations for SMS, Gmail/Email, and Payment Gateways."""
    current_settings = workspace.settings or {}
    gateways = current_settings.get("gateways", {})

    default_sms = {
        "provider": "kavenegar",
        "api_key": "",
        "sender_number": "",
        "pattern": "commerceflow-otp",
    }
    default_email = {
        "enabled": False,
        "smtp_host": "smtp.gmail.com",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_password": "",
        "sender_name": workspace.name or "CommerceFlow",
    }
    default_payment = {
        "provider": "zarinpal",
        "merchant_id": "",
        "sandbox": True,
    }

    return {
        "sms": {**default_sms, **gateways.get("sms", {})},
        "email": {**default_email, **gateways.get("email", {})},
        "payment": {**default_payment, **gateways.get("payment", {})},
    }


@router.put("/gateways")
async def update_gateways_settings(
    body: GatewaysSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Save SMS, Gmail SMTP, and Payment Gateway credentials."""
    current_settings = dict(workspace.settings or {})
    gateways = dict(current_settings.get("gateways", {}))

    if body.sms is not None:
        gateways["sms"] = body.sms
    if body.email is not None:
        gateways["email"] = body.email
    if body.payment is not None:
        gateways["payment"] = body.payment

    current_settings["gateways"] = gateways
    workspace.settings = current_settings
    db.add(workspace)
    await db.commit()
    await db.refresh(workspace)

    return {
        "status": "ok",
        "message": "تنظیمات درگاه‌ها و سامانه‌های ارتباطی با موفقیت ذخیره شد.",
        "gateways": gateways,
    }


@router.post("/gateways/test-sms")
async def test_sms_gateway(
    body: TestSmsRequest,
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Sends a live test SMS to verify the configured gateway."""
    gateways = (workspace.settings or {}).get("gateways", {})
    sms_cfg = gateways.get("sms", {})
    success, msg = await SMSService.send_otp(body.phone, "12345", sms_cfg)
    return {
        "success": success,
        "message": msg,
        "provider": sms_cfg.get("provider", "dev_console"),
    }


@router.post("/gateways/test-email")
async def test_email_gateway(
    body: TestEmailRequest,
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Sends a test email to verify Gmail / SMTP connectivity."""
    gateways = (workspace.settings or {}).get("gateways", {})
    email_cfg = gateways.get("email", {})
    html = f"""
    <div dir="rtl" style="font-family: Tahoma, sans-serif; padding: 25px; background-color: #f1f5f9; border-radius: 12px;">
        <h2 style="color: #4f46e5;">تست موفق اتصال ایمیل مارکتینگ CommerceFlow</h2>
        <p style="font-size: 14px; color: #334155;">این پیام تستی جهت تایید اتصال صحیح سرور جیمیل به فروشگاه {workspace.name} ارسال شده است.</p>
        <p style="font-size: 12px; color: #64748b; margin-top: 20px;">از این پس کدهای تایید و فاکتورها به صورت خودکار برای خریداران ارسال خواهد شد.</p>
    </div>
    """
    success, msg = EmailService.send_email(
        to_email=body.email,
        subject=f"تست موفق اتصال جیمیل به {workspace.name}",
        html_content=html,
        config=email_cfg,
    )
    return {
        "success": success,
        "message": msg,
    }


@router.post("/gateways/test-payment")
async def test_payment_gateway(
    body: TestPaymentRequest,
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Tests creating a payment request with ZarinPal / Zibal."""
    gateways = (workspace.settings or {}).get("gateways", {})
    pay_cfg = gateways.get("payment", {})
    result = await PaymentGatewayService.request_payment(
        amount_tomans=body.amount,
        description=f"تست اتصال درگاه پرداخت فروشگاه {workspace.name}",
        callback_url="http://localhost:5173/billing",
        config=pay_cfg,
    )
    return result


class PurgeDemoDataRequest(BaseModel):
    new_store_name: Optional[str] = None
    keep_products: bool = False


@router.post("/purge-demo-data")
async def purge_demo_data(
    body: PurgeDemoDataRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Completely purges all sample/demo mock data (orders, customers, comments, conversations, etc.)
    and transitions the workspace into a clean, real production store.
    """
    from sqlalchemy import delete
    from app.models.order import Order, OrderItem, Payment, Cart, CartItem
    from app.models.customer import Customer
    from app.models.product import Product, ProductVariant
    from app.models.inventory import InventoryItem, InventoryTransaction
    from app.models.instagram import InstagramComment
    from app.models.conversation import Conversation, Message
    from app.models.automation import FollowUp, AutomationExecution, AutomationRule
    from app.models.activity import ActivityLog

    wid = workspace.id

    # 1. Delete order payments & order items, then orders
    await db.execute(delete(Payment).where(Payment.workspace_id == wid))
    await db.execute(delete(OrderItem).where(OrderItem.order_id.in_(
        select(Order.id).where(Order.workspace_id == wid)
    )))
    await db.execute(delete(Order).where(Order.workspace_id == wid))

    # 2. Delete carts
    await db.execute(delete(CartItem).where(CartItem.cart_id.in_(
        select(Cart.id).where(Cart.workspace_id == wid)
    )))
    await db.execute(delete(Cart).where(Cart.workspace_id == wid))

    # 3. Delete conversations and messages
    await db.execute(delete(Message).where(Message.workspace_id == wid))
    await db.execute(delete(Conversation).where(Conversation.workspace_id == wid))

    # 4. Delete followups and customers
    await db.execute(delete(FollowUp).where(FollowUp.workspace_id == wid))
    await db.execute(delete(Customer).where(Customer.workspace_id == wid))

    # 5. Delete comments & automation executions
    await db.execute(delete(InstagramComment).where(InstagramComment.workspace_id == wid))
    await db.execute(delete(AutomationExecution).where(AutomationExecution.workspace_id == wid))
    await db.execute(delete(ActivityLog).where(ActivityLog.workspace_id == wid))

    # Reset execution counts on automation rules
    rules_res = await db.execute(select(AutomationRule).where(AutomationRule.workspace_id == wid))
    for r in rules_res.scalars().all():
        r.execution_count = 0
        db.add(r)

    # 6. Delete products & inventory if requested
    if not body.keep_products:
        await db.execute(delete(InventoryTransaction).where(InventoryTransaction.workspace_id == wid))
        await db.execute(delete(InventoryItem).where(InventoryItem.workspace_id == wid))
        await db.execute(delete(ProductVariant).where(ProductVariant.product_id.in_(
            select(Product.id).where(Product.workspace_id == wid)
        )))
        await db.execute(delete(Product).where(Product.workspace_id == wid))

    # 7. Update store name if provided
    if body.new_store_name and body.new_store_name.strip():
        workspace.name = body.new_store_name.strip()

    # Mark workspace as non-demo / production
    cfg = dict(workspace.settings or {})
    cfg["is_demo"] = False
    billing_cfg = dict(cfg.get("billing", {}))
    billing_cfg["invoices"] = []  # clear demo seed invoices
    cfg["billing"] = billing_cfg
    workspace.settings = cfg

    db.add(workspace)
    await db.commit()
    await db.refresh(workspace)

    return {
        "status": "ok",
        "message": "فروشگاه با موفقیت از حالت دمو خارج شد و تمام داده‌های تستی پاکسازی شدند.",
        "workspace_name": workspace.name,
        "is_demo": False,
    }


# ========================================================
# Storefront Builder & Customizer
# ========================================================

class StorefrontSettingsUpdate(BaseModel):
    store_description: Optional[str] = None
    store_notice: Optional[str] = None
    contact_phone: Optional[str] = None
    flash_sale_enabled: Optional[bool] = None
    flash_sale_title: Optional[str] = None
    flash_sale_discount_percent: Optional[int] = None
    flash_sale_ends_in_hours: Optional[int] = None
    social_proof_enabled: Optional[bool] = None
    ai_stylist_enabled: Optional[bool] = None
    stories: Optional[List[Dict[str, Any]]] = None
    reviews: Optional[List[Dict[str, Any]]] = None
    shipping_default_fee: Optional[int] = None
    shipping_free_threshold: Optional[int] = None


@router.get("/store")
async def get_storefront_settings(
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Fetches full storefront builder and customization settings for the admin."""
    settings = workspace.settings or {}
    storefront = settings.get("storefront", {})
    shipping_settings = settings.get("shipping", {})

    return {
        "store_name": workspace.name,
        "store_slug": workspace.slug,
        "store_description": settings.get("store_description") or "فروشگاه تخصصی پوشاک و مد روز",
        "store_notice": settings.get("store_notice") or "ارسال فوری با پست پیشتاز به سراسر کشور • ضمانت تعویض ۴۸ ساعته",
        "contact_phone": settings.get("contact_phone") or "۰۲۱-۸۸۸۸۹۹۹۹",
        "shipping_default_fee": shipping_settings.get("default_fee", 45000),
        "shipping_free_threshold": shipping_settings.get("free_shipping_threshold", 1000000),
        "flash_sale_enabled": storefront.get("flash_sale_enabled", True),
        "flash_sale_title": storefront.get("flash_sale_title", "پیشنهاد شگفت‌انگیز ۲۴ ساعته امروز"),
        "flash_sale_discount_percent": storefront.get("flash_sale_discount_percent", 35),
        "flash_sale_ends_in_hours": storefront.get("flash_sale_ends_in_hours", 14),
        "social_proof_enabled": storefront.get("social_proof_enabled", True),
        "ai_stylist_enabled": storefront.get("ai_stylist_enabled", True),
        "stories": storefront.get("stories", []),
        "reviews": storefront.get("reviews", []),
    }


@router.put("/store")
async def update_storefront_settings(
    body: StorefrontSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Updates storefront builder configurations, flash sale, stories, and policies."""
    settings = dict(workspace.settings or {})
    storefront = dict(settings.get("storefront", {}))
    shipping_settings = dict(settings.get("shipping", {}))

    if body.store_description is not None:
        settings["store_description"] = body.store_description.strip()
    if body.store_notice is not None:
        settings["store_notice"] = body.store_notice.strip()
    if body.contact_phone is not None:
        settings["contact_phone"] = body.contact_phone.strip()

    if body.shipping_default_fee is not None:
        shipping_settings["default_fee"] = body.shipping_default_fee
    if body.shipping_free_threshold is not None:
        shipping_settings["free_shipping_threshold"] = body.shipping_free_threshold
    settings["shipping"] = shipping_settings

    if body.flash_sale_enabled is not None:
        storefront["flash_sale_enabled"] = body.flash_sale_enabled
    if body.flash_sale_title is not None:
        storefront["flash_sale_title"] = body.flash_sale_title.strip()
    if body.flash_sale_discount_percent is not None:
        storefront["flash_sale_discount_percent"] = body.flash_sale_discount_percent
    if body.flash_sale_ends_in_hours is not None:
        storefront["flash_sale_ends_in_hours"] = body.flash_sale_ends_in_hours

    if body.social_proof_enabled is not None:
        storefront["social_proof_enabled"] = body.social_proof_enabled
    if body.ai_stylist_enabled is not None:
        storefront["ai_stylist_enabled"] = body.ai_stylist_enabled

    if body.stories is not None:
        storefront["stories"] = body.stories
    if body.reviews is not None:
        storefront["reviews"] = body.reviews

    settings["storefront"] = storefront
    workspace.settings = settings
    db.add(workspace)
    await db.commit()
    await db.refresh(workspace)

    return {
        "status": "ok",
        "message": "تنظیمات ویترین فروشگاه با موفقیت ذخیره و به‌روزرسانی شد.",
        "storefront": storefront,
    }




