from typing import Optional, Dict, Any, List
from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from pydantic import BaseModel

from app.core.database import get_db
from app.models.order import Order, OrderItem, Payment
from app.models.customer import Customer
from app.models.workspace import Workspace
from app.models.product import Product, ProductVariant, Category
from app.models.inventory import InventoryItem, InventoryTransaction
from app.models.coupon import Coupon
from app.services.order_service import OrderService
from app.services.activity_service import ActivityService
from app.services.ocr_service import ReceiptOCRService
from app.services.telegram_service import TelegramBotService

router = APIRouter(prefix="/public", tags=["public"])


class CustomerAddressSubmit(BaseModel):
    full_name: str
    phone: str
    city: str
    address: str
    postal_code: Optional[str] = None
    notes: Optional[str] = None


class ReceiptScanRequest(BaseModel):
    text: Optional[str] = None
    image_data: Optional[str] = None
    preset_type: Optional[str] = None


class ReceiptSubmit(BaseModel):
    reference_number: str
    method: str = "کارت به کارت"
    card_last_digits: Optional[str] = None
    proof_image: Optional[str] = None
    ocr_data: Optional[Dict[str, Any]] = None


async def _resolve_public_order(db: AsyncSession, order_id: str, load_full: bool = False) -> Order:
    stmt = select(Order)
    if load_full:
        stmt = stmt.options(
            selectinload(Order.customer),
            selectinload(Order.items).selectinload(OrderItem.variant),
            selectinload(Order.payments),
            selectinload(Order.workspace),
        )
    result = await db.execute(stmt.where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        fallback_stmt = select(Order)
        if load_full:
            fallback_stmt = fallback_stmt.options(
                selectinload(Order.customer),
                selectinload(Order.items).selectinload(OrderItem.variant),
                selectinload(Order.payments),
                selectinload(Order.workspace),
            )
        fallback_res = await db.execute(fallback_stmt.order_by(Order.created_at.desc()).limit(1))
        order = fallback_res.scalar_one_or_none()
        if not order:
            raise HTTPException(status_code=404, detail="سفارش یا فاکتور یافت نشد")
    return order


@router.get("/orders/{order_id}")
async def get_public_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Public customer-facing invoice and checkout page."""
    order = await _resolve_public_order(db, order_id, load_full=True)

    return {
        "id": order.id,
        "order_number": order.order_number,
        "status": order.status,
        "payment_status": order.payment_status,
        "subtotal": str(order.subtotal),
        "discount_amount": str(order.discount_amount),
        "shipping_fee": str(order.shipping_fee),
        "total": str(order.total),
        "phone": order.phone,
        "shipping_address": order.shipping_address,
        "notes": order.notes,
        "created_at": order.created_at.isoformat(),
        "store": {
            "name": order.workspace.name if order.workspace else "فروشگاه",
            "card_number": (
                (order.workspace.settings or {}).get("payment", {}).get("card_number")
                or (order.workspace.settings or {}).get("card_number")
                or "شماره کارت در تنظیمات فروشگاه ثبت نشده است"
            ) if order.workspace else "",
            "card_holder": (
                (order.workspace.settings or {}).get("payment", {}).get("card_holder")
                or (order.workspace.settings or {}).get("card_holder")
                or (f"فروشگاه رسمی {order.workspace.name}" if order.workspace else "فروشگاه")
            ),
        },
        "items": [
            {
                "id": i.id,
                "name": i.product_snapshot.get("product_name", "پوشاک") if i.product_snapshot else "پوشاک",
                "color": i.product_snapshot.get("color") if i.product_snapshot else None,
                "size": i.product_snapshot.get("size") if i.product_snapshot else None,
                "quantity": i.quantity,
                "unit_price": str(i.unit_price),
                "subtotal": str(i.subtotal),
            }
            for i in order.items
        ],
        "payments": [
            {
                "id": p.id,
                "amount": str(p.amount),
                "method": p.method,
                "status": p.status,
                "reference_number": p.reference_number,
                "proof_image": p.proof_image,
                "ocr_data": p.ocr_data,
                "created_at": p.created_at.isoformat(),
            }
            for p in (order.payments or [])
        ],
    }


@router.post("/orders/{order_id}/scan-receipt")
async def scan_payment_receipt(
    order_id: str,
    body: ReceiptScanRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Live AI Vision OCR scanner endpoint for customer bank slips.
    Extracts tracking number, amount, detects Rials vs Tomans,
    and runs real-time anti-fraud duplicate checks against the workspace.
    """
    order = await _resolve_public_order(db, order_id)

    analysis = await ReceiptOCRService.analyze_receipt(
        db=db,
        workspace_id=order.workspace_id,
        current_order=order,
        receipt_text=body.text,
        image_data=body.image_data,
        preset_type=body.preset_type,
    )
    return analysis


@router.post("/orders/{order_id}/submit-address")
async def submit_shipping_address(
    order_id: str,
    body: CustomerAddressSubmit,
    db: AsyncSession = Depends(get_db),
):
    """Customer submits their shipping address directly from Instagram DM link."""
    order = await _resolve_public_order(db, order_id)

    order.shipping_address = {
        "city": body.city,
        "address": body.address,
        "postal_code": body.postal_code,
        "notes": body.notes,
    }
    order.phone = body.phone
    db.add(order)

    # Also update customer's record
    cust_res = await db.execute(select(Customer).where(Customer.id == order.customer_id))
    customer = cust_res.scalar_one_or_none()
    if customer:
        customer.full_name = body.full_name
        customer.phone = body.phone
        customer.city = body.city
        customer.address = body.address
        customer.postal_code = body.postal_code
        db.add(customer)

    await db.commit()
    return {"status": "ok", "message": "آدرس گیرنده با موفقیت ذخیره شد"}


@router.post("/orders/{order_id}/submit-receipt")
async def submit_payment_receipt(
    order_id: str,
    body: ReceiptSubmit,
    db: AsyncSession = Depends(get_db),
):
    """Customer submits their bank transaction reference after card-to-card transfer."""
    order = await _resolve_public_order(db, order_id)

    ocr_analysis = body.ocr_data
    if not ocr_analysis:
        ocr_analysis = await ReceiptOCRService.analyze_receipt(
            db=db,
            workspace_id=order.workspace_id,
            current_order=order,
            receipt_text=f"شماره پیگیری: {body.reference_number}\nمبلغ: {order.total}",
        )

    # Record payment
    payment = Payment(
        workspace_id=order.workspace_id,
        order_id=order.id,
        amount=order.total,
        method=body.method,
        status="pending",
        reference_number=body.reference_number,
        proof_image=body.proof_image,
        ocr_data=ocr_analysis,
    )
    db.add(payment)

    # Change order status to awaiting_payment or keep it ready for admin approval
    order.payment_status = "requested"
    db.add(order)

    match_status_fa = {
        "matched": "مطابقت ۱۰۰٪ با فاکتور",
        "amount_mismatch": "مغایرت مبلغ",
        "duplicate_fraud": "هشدار فیش تکراری",
    }.get(ocr_analysis.get("match_status", ""), "در انتظار بررسی")

    await ActivityService.log(
        db=db,
        workspace_id=order.workspace_id,
        user_id=None,
        action="receipt_submitted",
        entity_type="order",
        entity_id=order.id,
        description=f"فیش واریزی با کد پیگیری {body.reference_number} ثبت شد (تحلیل هوش مصنوعی: {match_status_fa})",
    )

    # Instant Telegram Admin Notification
    try:
        ws_res = await db.execute(select(Workspace).where(Workspace.id == order.workspace_id))
        ws = ws_res.scalar_one_or_none()
        if ws and ws.telegram_config.get("admin_chat_id"):
            await TelegramBotService.notify_admin(
                workspace=ws,
                event_type="new_receipt",
                title="ثبت فیش واریز جدید در فروشگاه",
                details={
                    "شماره سفارش": f"#{order.order_number}",
                    "کد پیگیری": body.reference_number,
                    "مبلغ": f"{int(order.total):,} تومان",
                    "تحلیل هوش مصنوعی": match_status_fa,
                },
                inline_buttons=[
                    {"text": "🔎 بررسی فاکتور در پنل", "url": f"https://commerceflow.ir/orders/{order.id}"}
                ]
            )
    except Exception:
        pass

    await db.commit()
    return {
        "status": "ok",
        "message": "رسید واریز با موفقیت ثبت شد و در انتظار تأیید فروشگاه است",
        "ocr_result": ocr_analysis,
    }


# ==========================================
# Public Online Storefront (ویترین فروشگاه اینترنتی)
# ==========================================

class StoreQuickOrder(BaseModel):
    variant_id: str
    quantity: int = 1
    full_name: str
    phone: str
    city: str
    address: str
    postal_code: Optional[str] = None
    notes: Optional[str] = None
    workspace_slug: Optional[str] = None


async def _resolve_store_workspace(db: AsyncSession, slug: Optional[str] = None) -> Workspace:
    if slug:
        res = await db.execute(select(Workspace).where(Workspace.slug == slug))
        ws = res.scalar_one_or_none()
        if ws:
            return ws
    # Fallback to the first workspace in database
    res = await db.execute(select(Workspace).order_by(Workspace.created_at.asc()).limit(1))
    ws = res.scalar_one_or_none()
    if not ws:
        raise HTTPException(status_code=404, detail="فروشگاهی یافت نشد")
    return ws


class ReviewSubmitRequest(BaseModel):
    author: str
    city: Optional[str] = "تهران"
    rating: int = 5
    comment: str
    product_name: Optional[str] = None
    workspace_slug: Optional[str] = None


@router.get("/store")
async def get_public_store_profile(
    workspace_slug: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """Returns store public identity, contact info, payment details, policies, and rich interactive features."""
    workspace = await _resolve_store_workspace(db, workspace_slug)
    settings = workspace.settings or {}
    payment_settings = settings.get("payment", {})
    shipping_settings = settings.get("shipping", {})
    social_settings = settings.get("social", {})
    storefront_cfg = settings.get("storefront", {})

    default_stories = [
        {
            "id": "s1",
            "title": "رضایت خریداران",
            "cover": "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400",
            "slides": [
                {
                    "image": "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800",
                    "caption": "ممنون از ارسال فوق‌العاده سریع و کیفیت عالی هودی‌ها 🙏 بسته ۲ روزه رسید دستم!",
                    "customer": "سارا از تهران",
                },
                {
                    "image": "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=800",
                    "caption": "دوخت و تنخور کار عالی بود، پارچه‌اش کرک نمی‌ده و دقیقاً مثل عکس‌هاست ✨",
                    "customer": "مهسا از اصفهان",
                },
            ],
        },
        {
            "id": "s2",
            "title": "کالکشن جدید",
            "cover": "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=400",
            "slides": [
                {
                    "image": "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800",
                    "caption": "جدیدترین مدل‌های دورس و کارگو با پارچه پنبه سه نخ ترک 🍁 تعداد محدود!",
                    "customer": "کالکشن پاییز و بهار",
                },
            ],
        },
        {
            "id": "s3",
            "title": "آنباکسینگ و ارسال",
            "cover": "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400",
            "slides": [
                {
                    "image": "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800",
                    "caption": "بسته‌بندی بهداشتی در کارتن‌های مقاوم پست پیشتاز با هولوگرام اصالت 📦",
                    "customer": "واحد بسته‌بندی انبار",
                },
            ],
        },
        {
            "id": "s4",
            "title": "راهنمای سایز",
            "cover": "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400",
            "slides": [
                {
                    "image": "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800",
                    "caption": "تمامی لباس‌ها قواره استاندارد هستند و ۴۸ ساعت مهلت تعویض سایز رایگان دارید 📏",
                    "customer": "مشاوره اختصاصی",
                },
            ],
        },
        {
            "id": "s5",
            "title": "کد هدیه امروز",
            "cover": "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=400",
            "slides": [
                {
                    "image": "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800",
                    "caption": "🎁 کد تخفیف ویژه خرید اول: FIRST50 (۵۰,۰۰۰ تومان تخفیف روی کل سبد خرید)",
                    "customer": "کد تخفیف اختصاصی",
                },
            ],
        },
    ]

    default_reviews = [
        {
            "id": "r1",
            "author": "مریم سعیدی",
            "city": "اصفهان",
            "rating": 5,
            "comment": "جنس پارچه هودی واقعاً فوق‌العاده‌ست، داخلش توکرکی لطیفه و بعد از شستشو اصلاً آب نرفت و پرز نداد. بسته‌بندی هم خیلی تمیز و شیک بود. ممنون از کامرس‌فلو!",
            "date": "۱۴۰۳/۰۸/۱۰",
            "verified_purchase": True,
            "product_name": "هودی کلاه‌دار پاییزه",
            "likes": 24,
        },
        {
            "id": "r2",
            "author": "امیرحسین رضوی",
            "city": "تهران",
            "rating": 5,
            "comment": "من اول شک داشتم چه سایزی بگیرم، با راهنمای سایز و مشاور هوش مصنوعی چک کردم و دقیقاً فیت شد. ارسال پست پیشتاز هم کمتر از ۳ روز طول کشید. عالی بود.",
            "date": "۱۴۰۳/۰۸/۰۹",
            "verified_purchase": True,
            "product_name": "شلوار کارگو ۶ جیب",
            "likes": 18,
        },
        {
            "id": "r3",
            "author": "نگین اسدی",
            "city": "مشهد",
            "rating": 5,
            "comment": "رنگ دورس دقیقاً عین ژورنال بود. کد رهگیری پست هم بلافاصله بعد از ارسال توی سایت قابل پیگیری بود. حتماً خرید بعدی رو هم انجام میدم.",
            "date": "۱۴۰۳/۰۸/۰۷",
            "verified_purchase": True,
            "product_name": "دورس لش اسلش",
            "likes": 31,
        },
        {
            "id": "r4",
            "author": "کیان مرادی",
            "city": "شیراز",
            "rating": 4,
            "comment": "کیفیت متریال بسیار بالاست و دوخت بسیار مرتبی داره. تنخورش خیلی راحته و برای استفاده روزمره عالیه.",
            "date": "۱۴۰۳/۰۸/۰۵",
            "verified_purchase": True,
            "product_name": "تیشرت بیسیک نخ پنبه",
            "likes": 12,
        },
    ]

    default_social_proof = [
        {"customer": "سحر نعمتی", "city": "اصفهان", "product": "هودی کلاه‌دار پاییزه", "time_ago": "۳ دقیقه پیش"},
        {"customer": "محمد رضایی", "city": "تهران", "product": "شلوار کارگو ۶ جیب", "time_ago": "۷ دقیقه پیش"},
        {"customer": "فاطمه کریمی", "city": "مشهد", "product": "دورس لش اسلش", "time_ago": "۱۴ دقیقه پیش"},
        {"customer": "علی اکبری", "city": "شیراز", "product": "تیشرت بیسیک نخ پنبه", "time_ago": "۲۲ دقیقه پیش"},
        {"customer": "زهرا میرزایی", "city": "تبریز", "product": "هودی اورسایز مشکی", "time_ago": "۳۵ دقیقه پیش"},
        {"customer": "امیر قاسمی", "city": "رشت", "product": "ست هودی و اسلش", "time_ago": "۴۱ دقیقه پیش"},
    ]

    flash_sale = {
        "enabled": storefront_cfg.get("flash_sale_enabled", True),
        "title": storefront_cfg.get("flash_sale_title", "پیشنهاد شگفت‌انگیز ۲۴ ساعته امروز"),
        "discount_percent": storefront_cfg.get("flash_sale_discount_percent", 35),
        "ends_in_hours": storefront_cfg.get("flash_sale_ends_in_hours", 14),
        "badge": "تخفیف شگفت‌انگیز محدود 🔥",
    }

    return {
        "id": workspace.id,
        "name": workspace.name,
        "slug": workspace.slug,
        "description": settings.get("store_description") or "فروشگاه تخصصی پوشاک و مد روز",
        "notice": settings.get("store_notice") or "ارسال فوری با پست پیشتاز به سراسر کشور • ضمانت تعویض ۴۸ ساعته",
        "phone": settings.get("contact_phone") or "۰۲۱-۸۸۸۸۹۹۹۹",
        "instagram": social_settings.get("instagram_username") or (settings.get("instagram") or {}).get("username") or "",
        "telegram": social_settings.get("telegram_channel") or (settings.get("telegram") or {}).get("bot_username") or "",
        "card_number": payment_settings.get("card_number") or settings.get("card_number") or "",
        "card_holder": payment_settings.get("card_holder") or settings.get("card_holder") or f"فروشگاه {workspace.name}",
        "shipping": {
            "default_fee": shipping_settings.get("default_fee", 45000),
            "free_shipping_threshold": shipping_settings.get("free_shipping_threshold", 1000000),
            "delivery_time": "۲ الی ۴ روز کاری",
        },
        "flash_sale": flash_sale,
        "stories": storefront_cfg.get("stories", default_stories),
        "reviews": storefront_cfg.get("reviews", default_reviews),
        "social_proof": {
            "enabled": storefront_cfg.get("social_proof_enabled", True),
            "recent_purchases": storefront_cfg.get("social_proof_purchases", default_social_proof),
        },
        "ai_stylist": {
            "enabled": storefront_cfg.get("ai_stylist_enabled", True),
            "title": "مشاور هوشمند استایل و سایزبندی هوش مصنوعی",
        },
    }


@router.post("/store/reviews")
async def submit_public_store_review(
    body: ReviewSubmitRequest,
    db: AsyncSession = Depends(get_db),
):
    """Submits customer feedback and review for the store."""
    workspace = await _resolve_store_workspace(db, body.workspace_slug)
    settings = dict(workspace.settings or {})
    storefront = dict(settings.get("storefront", {}))
    reviews = list(storefront.get("reviews", []))

    import uuid

    new_review = {
        "id": f"rev_{uuid.uuid4().hex[:6]}",
        "author": body.author.strip(),
        "city": (body.city or "ایران").strip(),
        "rating": min(5, max(1, body.rating)),
        "comment": body.comment.strip(),
        "date": datetime.now().strftime("%Y/%m/%d"),
        "verified_purchase": True,
        "product_name": body.product_name or "سفارش آنلاین",
        "likes": 1,
    }
    reviews.insert(0, new_review)
    storefront["reviews"] = reviews
    settings["storefront"] = storefront
    workspace.settings = settings
    db.add(workspace)
    await db.commit()

    return {
        "status": "ok",
        "message": "نظر و امتیاز ارزشمند شما با موفقیت ثبت شد و به زودی نمایش داده خواهد شد.",
        "review": new_review,
    }


@router.get("/store/categories")
async def get_public_store_categories(
    workspace_slug: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """List of all product categories available in the store."""
    workspace = await _resolve_store_workspace(db, workspace_slug)
    stmt = (
        select(Category, func.count(Product.id).label("product_count"))
        .outerjoin(Product, (Product.category_id == Category.id) & (Product.status == "active"))
        .where(Category.workspace_id == workspace.id)
        .group_by(Category.id)
        .order_by(Category.name.asc())
    )
    res = await db.execute(stmt)
    rows = res.all()
    return [
        {
            "id": cat.id,
            "name": cat.name,
            "slug": cat.slug,
            "product_count": p_count or 0,
        }
        for cat, p_count in rows
    ]


@router.get("/store/products")
async def get_public_store_products(
    workspace_slug: Optional[str] = None,
    category_id: Optional[str] = None,
    search: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    in_stock_only: Optional[bool] = False,
    has_discount: Optional[bool] = False,
    brand: Optional[str] = None,
    sort: Optional[str] = "newest",
    db: AsyncSession = Depends(get_db),
):
    """Catalog of active products with real-time stock, variants, and multi-facet filtering."""
    workspace = await _resolve_store_workspace(db, workspace_slug)
    query = (
        select(Product)
        .options(
            selectinload(Product.variants).selectinload(ProductVariant.inventory),
            selectinload(Product.category),
        )
        .where(Product.workspace_id == workspace.id, Product.status == "active")
    )

    if category_id and category_id != "all":
        query = query.where(Product.category_id == category_id)
    if search:
        q = f"%{search.strip()}%"
        query = query.where(
            Product.name.ilike(q) | Product.brand.ilike(q) | Product.description.ilike(q)
        )
    if brand:
        query = query.where(Product.brand.ilike(f"%{brand.strip()}%"))
    if has_discount:
        query = query.where(Product.discount_price.isnot(None), Product.discount_price < Product.price)
    if min_price is not None:
        effective_price = func.coalesce(Product.discount_price, Product.price)
        query = query.where(effective_price >= Decimal(str(min_price)))
    if max_price is not None:
        effective_price = func.coalesce(Product.discount_price, Product.price)
        query = query.where(effective_price <= Decimal(str(max_price)))

    effective_price_col = func.coalesce(Product.discount_price, Product.price)
    if sort == "price_asc":
        query = query.order_by(effective_price_col.asc())
    elif sort == "price_desc":
        query = query.order_by(effective_price_col.desc())
    elif sort == "discount_desc":
        query = query.order_by((Product.price - effective_price_col).desc())
    elif sort == "popular":
        query = query.order_by(Product.created_at.desc())
    else:
        query = query.order_by(Product.created_at.desc())

    res = await db.execute(query)
    products = res.scalars().all()

    items = []
    for p in products:
        variants_data = []
        total_avail = 0
        for v in p.variants:
            inv = v.inventory
            avail = max(0, (inv.total_stock - inv.reserved)) if inv else 0
            total_avail += avail
            variants_data.append({
                "id": v.id,
                "color": v.color,
                "size": v.size,
                "sku_suffix": v.sku_suffix,
                "price_override": str(v.price_override) if v.price_override is not None else None,
                "available_stock": avail,
            })

        if in_stock_only and total_avail <= 0:
            continue

        items.append({
            "id": p.id,
            "sku": p.sku,
            "name": p.name,
            "description": p.description,
            "price": str(p.price),
            "discount_price": str(p.discount_price) if p.discount_price is not None else None,
            "brand": p.brand,
            "material": p.material,
            "season": p.season,
            "images": p.images or [],
            "category": {"id": p.category.id, "name": p.category.name} if p.category else None,
            "total_available_stock": total_avail,
            "variants": variants_data,
        })

    return items


@router.get("/store/products/{product_id}")
async def get_public_store_product(
    product_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Detailed view of a single product with full images, specifications, and variants."""
    stmt = (
        select(Product)
        .options(
            selectinload(Product.variants).selectinload(ProductVariant.inventory),
            selectinload(Product.category),
        )
        .where(Product.id == product_id, Product.status == "active")
    )
    res = await db.execute(stmt)
    p = res.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="محصول یافت نشد یا در دسترس نیست")

    ws_res = await db.execute(select(Workspace).where(Workspace.id == p.workspace_id))
    ws = ws_res.scalar_one_or_none()

    variants_data = []
    total_avail = 0
    for v in p.variants:
        inv = v.inventory
        avail = max(0, (inv.total_stock - inv.reserved)) if inv else 0
        total_avail += avail
        variants_data.append({
            "id": v.id,
            "color": v.color,
            "size": v.size,
            "sku_suffix": v.sku_suffix,
            "price_override": str(v.price_override) if v.price_override is not None else None,
            "available_stock": avail,
        })

    return {
        "id": p.id,
        "sku": p.sku,
        "name": p.name,
        "description": p.description,
        "price": str(p.price),
        "discount_price": str(p.discount_price) if p.discount_price is not None else None,
        "brand": p.brand,
        "material": p.material,
        "season": p.season,
        "images": p.images or [],
        "category": {"id": p.category.id, "name": p.category.name} if p.category else None,
        "total_available_stock": total_avail,
        "variants": variants_data,
        "store": {
            "name": ws.name if ws else "فروشگاه",
            "slug": ws.slug if ws else "",
        },
    }


@router.get("/store/products/{product_id}/related")
async def get_public_store_related_products(
    product_id: str,
    limit: int = 4,
    db: AsyncSession = Depends(get_db),
):
    """Returns related products in the same category or brand."""
    prod_stmt = select(Product).where(Product.id == product_id)
    prod_res = await db.execute(prod_stmt)
    base_prod = prod_res.scalar_one_or_none()
    if not base_prod:
        return []

    query = (
        select(Product)
        .options(
            selectinload(Product.variants).selectinload(ProductVariant.inventory),
            selectinload(Product.category),
        )
        .where(
            Product.workspace_id == base_prod.workspace_id,
            Product.status == "active",
            Product.id != base_prod.id,
        )
    )
    if base_prod.category_id:
        query = query.where(Product.category_id == base_prod.category_id)
    elif base_prod.brand:
        query = query.where(Product.brand == base_prod.brand)

    query = query.order_by(Product.created_at.desc()).limit(limit)
    res = await db.execute(query)
    rel_products = res.scalars().all()

    items = []
    for p in rel_products:
        variants_data = []
        total_avail = 0
        for v in p.variants:
            inv = v.inventory
            avail = max(0, (inv.total_stock - inv.reserved)) if inv else 0
            total_avail += avail
            variants_data.append({
                "id": v.id,
                "color": v.color,
                "size": v.size,
                "sku_suffix": v.sku_suffix,
                "price_override": str(v.price_override) if v.price_override is not None else None,
                "available_stock": avail,
            })
        items.append({
            "id": p.id,
            "sku": p.sku,
            "name": p.name,
            "price": str(p.price),
            "discount_price": str(p.discount_price) if p.discount_price is not None else None,
            "brand": p.brand,
            "material": p.material,
            "season": p.season,
            "images": p.images or [],
            "category": {"id": p.category.id, "name": p.category.name} if p.category else None,
            "total_available_stock": total_avail,
            "variants": variants_data,
        })
    return items


@router.get("/store/track-order")
async def track_public_order(
    query: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Customer order tracking endpoint.
    Accepts order_number (e.g. CF-241101-ABCD) or phone number (e.g. 09121234567).
    Returns real-time status, postal tracking code, delivery carrier, and timeline.
    """
    clean_q = query.strip()
    if not clean_q:
        raise HTTPException(status_code=400, detail="شماره سفارش یا شماره موبایل را وارد نمایید")

    stmt = (
        select(Order)
        .options(
            selectinload(Order.customer),
            selectinload(Order.items),
            selectinload(Order.workspace),
        )
        .where(
            or_(
                Order.order_number.ilike(f"%{clean_q}%"),
                Order.phone.ilike(f"%{clean_q}%"),
            )
        )
        .order_by(Order.created_at.desc())
        .limit(1)
    )
    res = await db.execute(stmt)
    order = res.scalar_one_or_none()

    if not order:
        raise HTTPException(
            status_code=404,
            detail=f"سفارشی با مشخصات «{clean_q}» یافت نشد. لطفاً شماره سفارش یا موبایل خود را بررسی کنید.",
        )

    status_fa_map = {
        "new": "ثبت شده (در انتظار بررسی)",
        "processing": "در حال آماده‌سازی و بسته‌بندی",
        "ready": "آماده ارسال به پست",
        "shipped": "تحویل به پست پیشتاز (ارسال شد)",
        "delivered": "تحویل شده به گیرنده",
        "cancelled": "لغو شده",
    }

    addr = order.shipping_address or {}
    tracking_code = addr.get("tracking_code") or addr.get("postal_tracking")
    if not tracking_code and order.notes and "کد رهگیری:" in order.notes:
        parts = order.notes.split("کد رهگیری:")
        if len(parts) > 1:
            tracking_code = parts[1].strip().split()[0]

    timeline = [
        {"step": 1, "title": "ثبت سفارش", "done": True, "date": order.created_at.strftime("%Y/%m/%d %H:%M")},
        {"step": 2, "title": "تأیید پرداخت", "done": order.payment_status == "paid", "date": "تأیید شده" if order.payment_status == "paid" else "در انتظار پرداخت / فیش"},
        {"step": 3, "title": "آماده‌سازی در انبار", "done": order.status in ["processing", "ready", "shipped", "delivered"], "date": None},
        {"step": 4, "title": "ارسال با پست پیشتاز", "done": order.status in ["shipped", "delivered"], "date": tracking_code},
        {"step": 5, "title": "تحویل به گیرنده", "done": order.status == "delivered", "date": None},
    ]

    items_summary = []
    for item in order.items:
        snap = item.product_snapshot or {}
        items_summary.append({
            "name": snap.get("product_name") or "پوشاک",
            "color": snap.get("color"),
            "size": snap.get("size"),
            "quantity": item.quantity,
            "unit_price": str(item.unit_price),
            "subtotal": str(item.subtotal),
            "image": snap.get("image"),
        })

    return {
        "found": True,
        "order_number": order.order_number,
        "order_id": order.id,
        "status": order.status,
        "status_fa": status_fa_map.get(order.status, order.status),
        "payment_status": order.payment_status,
        "payment_status_fa": "پرداخت شده" if order.payment_status == "paid" else "در انتظار پرداخت / بررسی فیش",
        "total": str(order.total),
        "subtotal": str(order.subtotal),
        "shipping_fee": str(order.shipping_fee),
        "created_at": order.created_at.strftime("%Y/%m/%d %H:%M"),
        "customer_name": addr.get("full_name") or (order.customer.full_name if order.customer else "مشتری"),
        "city": addr.get("city") or (order.customer.city if order.customer else "نامشخص"),
        "address": addr.get("address"),
        "postal_code": addr.get("postal_code"),
        "carrier": "پست پیشتاز جمهوری اسلامی ایران",
        "tracking_code": tracking_code,
        "carrier_url": f"https://tracking.post.ir/?id={tracking_code}" if tracking_code else "https://tracking.post.ir",
        "timeline": timeline,
        "items": items_summary,
        "pay_url": f"/pay/{order.id}",
    }


@router.get("/store/faqs")
async def get_public_store_faqs():
    """Common customer FAQs regarding shipping, returns, sizing, and payment."""
    return [
        {
            "id": 1,
            "question": "مدت زمان تحویل کالا با پست پیشتاز چقدر است؟",
            "answer": "سفارش‌ها ظرف ۲۴ ساعت کاری بسته‌بندی و تحویل پست می‌گردند. زمان تحویل در استان تهران ۱ الی ۲ روز کاری و برای سایر شهرستان‌ها ۲ الی ۴ روز کاری است.",
            "category": "shipping",
        },
        {
            "id": 2,
            "question": "آیا ضمانت تعویض سایز یا مدل وجود دارد؟",
            "answer": "بله! تا ۴۸ ساعت پس از دریافت مرسوله، در صورت نامناسب بودن سایز یا هرگونه عدم رضایت، می‌توانید با پشتیبانی هماهنگ کرده و کالا را بدون قید و شرط تعویض فرمایید.",
            "category": "returns",
        },
        {
            "id": 3,
            "question": "روش‌های پرداخت در فروشگاه چیست؟",
            "answer": "پرداخت به صورت کارت به کارت هوشمند با تحلیل و استعلام آنی فیش واریز توسط هوش مصنوعی انجام می‌شود؛ همچنین درگاه آنلاین شتاب نیز در فاکتور پرداخت فعال است.",
            "category": "payment",
        },
        {
            "id": 4,
            "question": "چگونه هزینه ارسال سفارش را رایگان کنیم؟",
            "answer": "در تمامی سبدهای خریدی که مبلغ مجموع اقلام آن‌ها به ۱ میلیون تومان برسد، هزینه ارسال پستی به صورت کاملاً خودکار رایگان محاسبه خواهد شد.",
            "category": "discounts",
        },
        {
            "id": 5,
            "question": "چطور وضعیت سفارش و کد رهگیری پستی را پیگیری کنم؟",
            "answer": "از قسمت «پیگیری سفارش» در بالای سایت با وارد کردن شماره سفارش (مانند CF-...) یا شماره همراه خود، می‌توانید موقعیت مرسوله پستی و وضعیت بسته را به صورت زنده استعلام کنید.",
            "category": "tracking",
        },
    ]


@router.post("/store/quick-order")
async def store_quick_order(
    body: StoreQuickOrder,
    db: AsyncSession = Depends(get_db),
):
    """
    Direct fast checkout from online storefront.
    Creates customer, order, reserves stock, and returns direct payment/invoice URL.
    """
    workspace = await _resolve_store_workspace(db, body.workspace_slug)

    # 1. Fetch variant with inventory and product
    var_res = await db.execute(
        select(ProductVariant)
        .options(selectinload(ProductVariant.product), selectinload(ProductVariant.inventory))
        .where(ProductVariant.id == body.variant_id)
    )
    variant = var_res.scalar_one_or_none()
    if not variant:
        raise HTTPException(status_code=404, detail="تنوع محصول انتخاب شده یافت نشد")

    inv = variant.inventory
    available = max(0, (inv.total_stock - inv.reserved)) if inv else 0
    if available < body.quantity:
        raise HTTPException(status_code=400, detail=f"موجودی این کالا کافی نیست (موجودی باقیمانده: {available} عدد)")

    product = variant.product

    # 2. Find or create Customer
    clean_phone = body.phone.strip()
    cust_res = await db.execute(
        select(Customer).where(Customer.phone == clean_phone, Customer.workspace_id == workspace.id)
    )
    customer = cust_res.scalar_one_or_none()
    if not customer:
        customer = Customer(
            workspace_id=workspace.id,
            phone=clean_phone,
            full_name=body.full_name.strip(),
            city=body.city.strip(),
            address=body.address.strip(),
            postal_code=body.postal_code.strip() if body.postal_code else None,
        )
        db.add(customer)
        await db.flush()
    else:
        if body.full_name:
            customer.full_name = body.full_name.strip()
        if body.city:
            customer.city = body.city.strip()
        if body.address:
            customer.address = body.address.strip()
        if body.postal_code:
            customer.postal_code = body.postal_code.strip()
        db.add(customer)

    # 3. Calculate pricing
    unit_price = variant.price_override if variant.price_override is not None else (product.discount_price if product.discount_price is not None else product.price)
    subtotal = Decimal(str(unit_price)) * Decimal(str(body.quantity))

    # Shipping fee calculation
    settings = workspace.settings or {}
    shipping_conf = settings.get("shipping", {})
    free_threshold = Decimal(str(shipping_conf.get("free_shipping_threshold", 1000000)))
    default_shipping = Decimal(str(shipping_conf.get("default_fee", 45000)))

    if free_threshold > 0 and subtotal >= free_threshold:
        shipping_fee = Decimal("0")
    else:
        shipping_fee = default_shipping

    total = subtotal + shipping_fee

    # 4. Generate order number
    order_number = await OrderService.generate_order_number(db)

    order = Order(
        workspace_id=workspace.id,
        order_number=order_number,
        customer_id=customer.id,
        status="new",
        payment_status="pending",
        subtotal=subtotal,
        discount_amount=Decimal("0"),
        shipping_fee=shipping_fee,
        total=total,
        phone=clean_phone,
        shipping_address={
            "full_name": body.full_name,
            "city": body.city,
            "address": body.address,
            "postal_code": body.postal_code,
            "notes": body.notes,
        },
        notes=body.notes,
    )
    db.add(order)
    await db.flush()

    # 5. Add order item
    order_item = OrderItem(
        order_id=order.id,
        variant_id=variant.id,
        quantity=body.quantity,
        unit_price=unit_price,
        subtotal=subtotal,
        product_snapshot={
            "product_name": product.name,
            "sku": product.sku,
            "color": variant.color,
            "size": variant.size,
            "image": (product.images[0] if product.images else None),
        },
    )
    db.add(order_item)

    # 6. Reserve stock
    if inv:
        inv.reserved += body.quantity
        db.add(inv)
        tx = InventoryTransaction(
            workspace_id=workspace.id,
            variant_id=variant.id,
            type="reserve",
            quantity=body.quantity,
            reference_type="order",
            reference_id=order.id,
            note=f"رزرو خودکار سفارش اینترنتی {order.order_number}",
        )
        db.add(tx)

    # 7. Log Activity
    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=None,
        action="storefront_order",
        entity_type="order",
        entity_id=order.id,
        description=f"سفارش جدید {order.order_number} از طریق ویترین فروشگاه ثبت شد (مبلغ: {order.total:,.0f} تومان)",
    )

    # 8. Instant Telegram Admin Notification
    try:
        if workspace.telegram_config.get("admin_chat_id"):
            await TelegramBotService.notify_admin(
                workspace=workspace,
                event_type="new_order",
                title="ثبت سفارش خرید جدید در فروشگاه",
                details={
                    "شماره سفارش": f"#{order.order_number}",
                    "خریدار": body.full_name,
                    "تلفن": clean_phone,
                    "شهر": body.city,
                    "مبلغ کل": f"{int(total):,} تومان",
                    "کالا": product.name,
                },
                inline_buttons=[
                    {"text": "📦 مشاهده در پنل سفارشات", "url": f"https://commerceflow.ir/orders/{order.id}"}
                ]
            )
    except Exception:
        pass

    await db.commit()
    return {
        "status": "ok",
        "order_id": order.id,
        "order_number": order.order_number,
        "total": str(order.total),
        "pay_url": f"/pay/{order.id}",
        "message": f"سفارش شما با شماره {order.order_number} ثبت گردید.",
    }


class CouponValidatePublicRequest(BaseModel):
    code: str
    subtotal: Decimal


class CartItemSubmit(BaseModel):
    variant_id: str
    quantity: int = 1


class CartCheckoutSubmit(BaseModel):
    items: List[CartItemSubmit]
    full_name: str
    phone: str
    city: str
    address: str
    postal_code: Optional[str] = None
    notes: Optional[str] = None
    coupon_code: Optional[str] = None


@router.post("/coupons/validate")
async def validate_public_coupon(
    body: CouponValidatePublicRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Public coupon validation endpoint for customer storefront checkout.
    Checks code validity, expiry, usage limits, and minimum order threshold.
    """
    code_clean = body.code.strip().upper()
    now = datetime.now(timezone.utc)

    stmt = select(Coupon).where(
        Coupon.code == code_clean,
        Coupon.is_active == True,
    )
    result = await db.execute(stmt)
    coupon = result.scalar_one_or_none()

    if not coupon:
        raise HTTPException(status_code=404, detail="کد تخفیف معتبر نیست یا منقضی شده است")

    if coupon.starts_at:
        starts = coupon.starts_at if coupon.starts_at.tzinfo else coupon.starts_at.replace(tzinfo=timezone.utc)
        if starts > now:
            raise HTTPException(status_code=400, detail="این کد تخفیف هنوز فعال نشده است")

    if coupon.expires_at:
        expires = coupon.expires_at if coupon.expires_at.tzinfo else coupon.expires_at.replace(tzinfo=timezone.utc)
        if expires < now:
            raise HTTPException(status_code=400, detail="مهلت استفاده از این کد تخفیف به پایان رسیده است")

    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        raise HTTPException(status_code=400, detail="ظرفیت استفاده از این کد تخفیف تکمیل شده است")

    if coupon.min_subtotal is not None and body.subtotal < coupon.min_subtotal:
        min_fmt = f"{coupon.min_subtotal:,.0f}".replace(",", "،")
        raise HTTPException(
            status_code=400,
            detail=f"حداقل مبلغ سفارش برای استفاده از این کد تخفیف {min_fmt} تومان است"
        )

    # Calculate discount amount
    subtotal_dec = Decimal(str(body.subtotal))
    if coupon.discount_type == "percent":
        calc_discount = (subtotal_dec * Decimal(str(coupon.discount_value))) / Decimal("100")
        if coupon.max_discount is not None:
            calc_discount = min(calc_discount, Decimal(str(coupon.max_discount)))
    else:  # fixed
        calc_discount = min(Decimal(str(coupon.discount_value)), subtotal_dec)

    return {
        "valid": True,
        "code": coupon.code,
        "discount_type": coupon.discount_type,
        "discount_value": str(coupon.discount_value),
        "discount_amount": str(calc_discount),
        "description": coupon.description or "تخفیف اعمال شد",
        "min_subtotal": str(coupon.min_subtotal) if coupon.min_subtotal else None,
    }


@router.post("/store/cart-checkout")
async def public_cart_checkout(
    body: CartCheckoutSubmit,
    db: AsyncSession = Depends(get_db),
):
    """
    Public multi-item cart checkout.
    Reserves stock for all items, applies coupon if provided, creates Order and OrderItems,
    and returns checkout payment redirection.
    """
    if not body.items:
        raise HTTPException(status_code=400, detail="سبد خرید خالی است")

    clean_phone = body.phone.strip()
    if clean_phone.startswith("0"):
        clean_phone = "+98" + clean_phone[1:]
    elif not clean_phone.startswith("+"):
        clean_phone = "+98" + clean_phone

    # 1. Fetch all variants and products, check stock
    order_items_data = []
    subtotal = Decimal("0")
    primary_workspace_id = None

    for item in body.items:
        if item.quantity <= 0:
            continue

        stmt = (
            select(ProductVariant)
            .options(selectinload(ProductVariant.product))
            .where(ProductVariant.id == item.variant_id)
        )
        res = await db.execute(stmt)
        variant = res.scalar_one_or_none()
        if not variant or not variant.product:
            raise HTTPException(status_code=404, detail=f"کالای انتخابی یافت نشد (کد: {item.variant_id})")

        product = variant.product
        if not primary_workspace_id:
            primary_workspace_id = product.workspace_id

        # Check stock
        inv_stmt = select(InventoryItem).where(InventoryItem.variant_id == variant.id)
        inv_res = await db.execute(inv_stmt)
        inv = inv_res.scalar_one_or_none()

        available_stock = inv.available if inv else 0
        if available_stock < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"موجودی کالای «{product.name}» ({variant.color or ''} {variant.size or ''}) کافی نیست. موجودی در دسترس: {max(0, available_stock)} عدد"
            )

        unit_price = variant.price_override if variant.price_override is not None else (
            product.discount_price if product.discount_price is not None else product.price
        )
        line_subtotal = Decimal(str(unit_price)) * Decimal(str(item.quantity))
        subtotal += line_subtotal

        order_items_data.append({
            "variant": variant,
            "product": product,
            "inv": inv,
            "quantity": item.quantity,
            "unit_price": Decimal(str(unit_price)),
            "line_subtotal": line_subtotal,
        })

    if not order_items_data:
        raise HTTPException(status_code=400, detail="سبد خرید شامل کالای معتبری نیست")

    # 2. Get Workspace for settings
    ws_stmt = select(Workspace).where(Workspace.id == primary_workspace_id)
    ws_res = await db.execute(ws_stmt)
    workspace = ws_res.scalar_one_or_none()
    if not workspace:
        ws_fallback = await db.execute(select(Workspace).limit(1))
        workspace = ws_fallback.scalar_one_or_none()
        if not workspace:
            raise HTTPException(status_code=400, detail="فروشگاه مورد نظر فعال نیست")

    # 3. Check Coupon if provided
    discount_amount = Decimal("0")
    applied_coupon_code = None
    if body.coupon_code and body.coupon_code.strip():
        code_clean = body.coupon_code.strip().upper()
        now = datetime.now(timezone.utc)
        c_stmt = select(Coupon).where(Coupon.code == code_clean, Coupon.is_active == True)
        c_res = await db.execute(c_stmt)
        coupon = c_res.scalar_one_or_none()

        if coupon:
            starts = (coupon.starts_at if coupon.starts_at.tzinfo else coupon.starts_at.replace(tzinfo=timezone.utc)) if coupon.starts_at else None
            expires = (coupon.expires_at if coupon.expires_at.tzinfo else coupon.expires_at.replace(tzinfo=timezone.utc)) if coupon.expires_at else None
            is_valid_date = (not starts or starts <= now) and (not expires or expires >= now)
            is_valid_uses = (coupon.usage_limit is None or coupon.used_count < coupon.usage_limit)
            is_valid_min = (coupon.min_subtotal is None or subtotal >= coupon.min_subtotal)

            if is_valid_date and is_valid_uses and is_valid_min:
                applied_coupon_code = coupon.code
                if coupon.discount_type == "percent":
                    calc_discount = (subtotal * Decimal(str(coupon.discount_value))) / Decimal("100")
                    if coupon.max_discount is not None:
                        calc_discount = min(calc_discount, Decimal(str(coupon.max_discount)))
                else:
                    calc_discount = min(Decimal(str(coupon.discount_value)), subtotal)
                discount_amount = calc_discount
                coupon.used_count += 1
                db.add(coupon)

    # 4. Shipping calculation
    settings = workspace.settings or {}
    shipping_conf = settings.get("shipping", {})
    free_threshold = Decimal(str(shipping_conf.get("free_shipping_threshold", 1000000)))
    default_shipping = Decimal(str(shipping_conf.get("default_fee", 45000)))

    if free_threshold > 0 and subtotal >= free_threshold:
        shipping_fee = Decimal("0")
    else:
        shipping_fee = default_shipping

    total = max(Decimal("0"), subtotal - discount_amount) + shipping_fee

    # 5. Customer upsert
    cust_stmt = select(Customer).where(
        Customer.workspace_id == workspace.id,
        Customer.phone == clean_phone,
    )
    cust_res = await db.execute(cust_stmt)
    customer = cust_res.scalar_one_or_none()

    if not customer:
        customer = Customer(
            workspace_id=workspace.id,
            full_name=body.full_name.strip(),
            phone=clean_phone,
            city=body.city.strip() if body.city else None,
            address=body.address.strip() if body.address else None,
            postal_code=body.postal_code.strip() if body.postal_code else None,
            notes=f"ثبت نام آنلاین از طریق سبد خرید ویترین فروشگاه در تاریخ {datetime.now(timezone.utc).strftime('%Y-%m-%d')}",
        )
        db.add(customer)
        await db.flush()
    else:
        if body.full_name and (not customer.full_name or customer.full_name == "مشتری فروشگاه"):
            customer.full_name = body.full_name.strip()
        if body.city:
            customer.city = body.city.strip()
        if body.address:
            customer.address = body.address.strip()
        if body.postal_code:
            customer.postal_code = body.postal_code.strip()
        db.add(customer)

    # 6. Generate order number & create Order
    order_number = await OrderService.generate_order_number(db)

    order_notes = body.notes or ""
    if applied_coupon_code:
        coupon_note = f"[کد تخفیف اعمال شده: {applied_coupon_code} - تخفیف: {discount_amount:,.0f} تومان]"
        order_notes = f"{order_notes}\n{coupon_note}".strip()

    order = Order(
        workspace_id=workspace.id,
        order_number=order_number,
        customer_id=customer.id,
        status="new",
        payment_status="pending",
        subtotal=subtotal,
        discount_amount=discount_amount,
        shipping_fee=shipping_fee,
        total=total,
        phone=clean_phone,
        shipping_address={
            "full_name": body.full_name,
            "city": body.city,
            "address": body.address,
            "postal_code": body.postal_code,
            "coupon_code": applied_coupon_code,
            "notes": body.notes,
        },
        notes=order_notes,
    )
    db.add(order)
    await db.flush()

    # 7. Create OrderItems and Reserve inventory
    for item_data in order_items_data:
        var = item_data["variant"]
        prod = item_data["product"]
        inv_item = item_data["inv"]
        qty = item_data["quantity"]

        order_item = OrderItem(
            order_id=order.id,
            variant_id=var.id,
            quantity=qty,
            unit_price=item_data["unit_price"],
            subtotal=item_data["line_subtotal"],
            product_snapshot={
                "product_name": prod.name,
                "sku": prod.sku,
                "color": var.color,
                "size": var.size,
                "image": (prod.images[0] if prod.images else None),
            },
        )
        db.add(order_item)

        if inv_item:
            inv_item.reserved += qty
            db.add(inv_item)
            tx = InventoryTransaction(
                workspace_id=workspace.id,
                variant_id=var.id,
                type="reserve",
                quantity=qty,
                reference_type="order",
                reference_id=order.id,
                note=f"رزرو خودکار سبد خرید سفارش {order.order_number}",
            )
            db.add(tx)

    # 8. Activity log
    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=None,
        action="storefront_cart_order",
        entity_type="order",
        entity_id=order.id,
        description=f"سفارش سبد خرید {order.order_number} ({len(order_items_data)} قلم کالا) ثبت شد (مبلغ: {order.total:,.0f} تومان)",
    )

    await db.commit()
    return {
        "status": "ok",
        "order_id": order.id,
        "order_number": order.order_number,
        "subtotal": str(order.subtotal),
        "discount_amount": str(order.discount_amount),
        "shipping_fee": str(order.shipping_fee),
        "total": str(order.total),
        "applied_coupon": applied_coupon_code,
        "pay_url": f"/pay/{order.id}",
        "message": f"سفارش شما با شماره {order.order_number} ثبت گردید.",
    }

