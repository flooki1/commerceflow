from datetime import datetime, timedelta, timezone
from typing import Optional, List, Dict, Any
import uuid
import time

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.workspace import Workspace, TeamMember
from app.models.order import Order
from app.models.automation import AutomationRule
from app.models.user import User

router = APIRouter(prefix="/billing", tags=["billing"])

PLANS_CATALOG = [
    {
        "id": "free",
        "name": "پلن آزمایشی (Starter)",
        "badge": "رایگان",
        "description": "مناسب شروع کسب‌وکار و تست قابلیت‌های فروش خودکار",
        "price_monthly": 0,
        "price_yearly": 0,
        "max_orders": 100,
        "max_team_members": 1,
        "max_instagram_accounts": 1,
        "direct_quota": "۳۰۰ پاسخ خودکار در ماه",
        "features": [
            "اتصال ۱ پیج اینستاگرام",
            "تا ۱۰۰ سفارش در ماه",
            "۳۰۰ پاسخ خودکار به کامنت و دایرکت",
            "صدور فاکتور آنلاین پرداخت و بارکد",
            "گزارش پایه فروش",
            "پشتیبانی تیکتی",
        ],
        "is_popular": False,
    },
    {
        "id": "pro",
        "name": "پلن حرفه‌ای (Growth Pro)",
        "badge": "پیشنهادی",
        "description": "پرفروش‌ترین پلن برای آنلاین‌شاپ‌های فعال و در حال رشد",
        "price_monthly": 390000,
        "price_yearly": 3270000,  # ~30% discount (272,500/mo)
        "discount_percent": 30,
        "max_orders": 1500,
        "max_team_members": 5,
        "max_instagram_accounts": 1,
        "direct_quota": "نامحدود",
        "features": [
            "اتصال ۱ پیج اینستاگرام با وب‌هوک اختصاصی",
            "ثبت تا ۱,۵۰۰ سفارش در ماه",
            "دایرکت و کامنت هوش مصنوعی کامپکت نامحدود",
            "فاکتور پرداخت آنلاین امن (/pay/:id)",
            "مدیریت انبار پیشرفته و هشدار اتمام موجودی",
            "۵ دسترسی ادمین و اپراتورهای فروش",
            "گزارش‌های پیشرفته مالی و پرفروش‌ترین کالاها",
            "پشتیبانی اولویت‌دار تلگرام و تماس تلفنی",
        ],
        "is_popular": True,
    },
    {
        "id": "enterprise",
        "name": "پلن سازمان و مقیاس (Enterprise)",
        "badge": "کامل‌ترین",
        "description": "برای برندهای بزرگ، فروشگاه‌های زنجیره‌ای و حجم بالای فروش",
        "price_monthly": 890000,
        "price_yearly": 7470000,  # ~30% discount (622,500/mo)
        "discount_percent": 30,
        "max_orders": 999999,
        "max_team_members": 999,
        "max_instagram_accounts": 3,
        "direct_quota": "نامحدود با حداکثر سرعت",
        "features": [
            "اتصال تا ۳ پیج اینستاگرام همزمان",
            "سفارش‌گیری و پردازش کاملاً نامحدود",
            "اتوماسیون هوش مصنوعی بدون سقف و ضد اسپم هوشمند",
            "امکان استفاده از دامنه اختصاصی برای فاکتورها",
            "کاربران و اپراتورهای نامحدود با سطوح دسترسی سفارشی",
            "API اختصاصی جهت اتصال به نرم‌افزارهای حسابداری",
            "مدیر اختصاصی حساب (Account Manager) و پشتیبانی ۲۴/۷ VIP",
        ],
        "is_popular": False,
    },
]


class UpgradeRequest(BaseModel):
    plan: str  # 'free', 'pro', 'enterprise'
    cycle: str = "monthly"  # 'monthly', 'yearly'
    gateway: str = "mock_instant"  # 'zarinpal', 'mock_instant'


@router.get("/plans")
async def get_plans():
    """Return all available plans and pricing options."""
    return {"plans": PLANS_CATALOG}


@router.get("/status")
async def get_billing_status(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Return current subscription status, usage, limits, and days remaining."""
    plan_id = workspace.plan or "free"
    matching_plan = next((p for p in PLANS_CATALOG if p["id"] == plan_id), PLANS_CATALOG[0])

    # Count orders created in the last 30 days
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    order_count_res = await db.execute(
        select(func.count(Order.id)).where(
            Order.workspace_id == workspace.id,
            Order.created_at >= thirty_days_ago,
        )
    )
    orders_used = order_count_res.scalar() or 0

    # Count team members
    members_res = await db.execute(
        select(func.count(TeamMember.id)).where(
            TeamMember.workspace_id == workspace.id,
            TeamMember.is_active == True,
        )
    )
    team_count = members_res.scalar() or 1

    # Count automations executed
    rules_res = await db.execute(
        select(AutomationRule).where(AutomationRule.workspace_id == workspace.id)
    )
    rules = rules_res.scalars().all()
    automations_count = 0
    for r in rules:
        try:
            automations_count += int(r.execution_count or 0)
        except (ValueError, TypeError):
            pass

    # Calculate expiration and days remaining
    days_left = workspace.days_remaining
    is_active = workspace.is_subscription_active

    max_orders = matching_plan["max_orders"]
    orders_percent = round((orders_used / max_orders) * 100, 1) if max_orders < 999999 else round(min(100, (orders_used / 1000) * 100), 1)

    billing_settings = (workspace.settings or {}).get("billing", {})

    return {
        "current_plan": plan_id,
        "plan_title": matching_plan["name"],
        "plan_badge": matching_plan["badge"],
        "is_active": is_active,
        "days_remaining": days_left,
        "expires_at": workspace.plan_expires_at.isoformat() if workspace.plan_expires_at else None,
        "orders_used": orders_used,
        "orders_limit": max_orders,
        "orders_percent": min(100.0, orders_percent),
        "automations_used": automations_count,
        "automations_limit": matching_plan["direct_quota"],
        "team_members_count": team_count,
        "team_members_limit": matching_plan["max_team_members"],
        "billing_cycle": billing_settings.get("cycle", "monthly"),
        "gateway": billing_settings.get("last_gateway", "زرین‌پال"),
    }


@router.get("/invoices")
async def get_invoices(
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Return past billing invoices and transactions for the workspace."""
    billing_settings = (workspace.settings or {}).get("billing", {})
    invoices = billing_settings.get("invoices", [])

    return {"invoices": invoices or []}


@router.post("/upgrade")
async def upgrade_or_renew_subscription(
    req: UpgradeRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Upgrade or renew the workspace subscription plan."""
    target_plan = next((p for p in PLANS_CATALOG if p["id"] == req.plan), None)
    if not target_plan:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="پلن انتخابی معتبر نمی‌باشد")

    # Calculate price
    if req.cycle == "yearly":
        price = target_plan["price_yearly"]
        cycle_days = 365
        cycle_title = "سالانه (۳۰٪ تخفیف)"
    else:
        price = target_plan["price_monthly"]
        cycle_days = 30
        cycle_title = "ماهانه"

    now = datetime.utcnow()
    # If currently active and expires in future, extend from expiry
    current_expiry = workspace.plan_expires_at
    if current_expiry and current_expiry > now:
        new_expiry = current_expiry + timedelta(days=cycle_days)
    else:
        new_expiry = now + timedelta(days=cycle_days)

    workspace.plan = req.plan
    workspace.plan_expires_at = new_expiry

    # Create invoice entry
    inv_num = f"INV-{int(time.time()) % 900000 + 100000}"
    tracking_code = f"ZP-{int(time.time() * 1000) % 90000000 + 10000000}"

    invoice_entry = {
        "id": str(uuid.uuid4()),
        "invoice_number": inv_num,
        "plan": req.plan,
        "plan_name": target_plan["name"],
        "cycle": cycle_title,
        "amount": price,
        "created_at": datetime.now().strftime("%Y/%m/%d - %H:%M"),
        "status": "paid",
        "status_title": "پرداخت موفق",
        "gateway": "درگاه اینترنتی زرین‌پال" if req.gateway == "zarinpal" else "پرداخت تستی آنی",
        "tracking_code": tracking_code,
    }

    # Save to workspace settings
    current_settings = dict(workspace.settings or {})
    billing_data = dict(current_settings.get("billing", {}))
    billing_data["cycle"] = req.cycle
    billing_data["last_gateway"] = invoice_entry["gateway"]
    existing_invoices = list(billing_data.get("invoices", []))
    existing_invoices.insert(0, invoice_entry)
    billing_data["invoices"] = existing_invoices
    current_settings["billing"] = billing_data

    workspace.settings = current_settings
    await db.commit()
    await db.refresh(workspace)

    return {
        "success": True,
        "message": f"اشتراک فروشگاه با موفقیت به {target_plan['name']} ارتقا/تمدید یافت.",
        "invoice": invoice_entry,
        "plan": workspace.plan,
        "days_remaining": workspace.days_remaining,
        "expires_at": workspace.plan_expires_at.isoformat() if workspace.plan_expires_at else None,
    }
