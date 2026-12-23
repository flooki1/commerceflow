import math
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.order import Order, OrderItem, Payment, Cart
from app.models.customer import Customer
from app.models.product import ProductVariant, Product
from app.models.inventory import InventoryItem
from app.models.workspace import Workspace
from app.models.user import User
from app.schemas.order import (
    OrderCreate, OrderOut, OrderListOut, OrderStatusUpdate,
    PaymentCreate, PaginatedOrders, BulkOrderStatusUpdate
)
from app.services.order_service import OrderService
from app.services.inventory_service import InventoryService
from app.services.activity_service import ActivityService
from app.services.notification_gateway_service import SMSService
from app.services.telegram_service import TelegramBotService

router = APIRouter(prefix="/orders", tags=["orders"])


@router.get("", response_model=PaginatedOrders)
async def list_orders(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    payment_status: Optional[str] = None,
    customer_id: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = select(Order).options(
        selectinload(Order.items).selectinload(OrderItem.variant),
        selectinload(Order.customer),
    ).where(Order.workspace_id == workspace.id)
    if status:
        query = query.where(Order.status == status)
    if payment_status:
        query = query.where(Order.payment_status == payment_status)
    if customer_id:
        query = query.where(Order.customer_id == customer_id)
    if search:
        q = f"%{search}%"
        query = query.where(Order.order_number.ilike(q))

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar() or 0
    query = query.order_by(Order.created_at.desc()).offset((page - 1) * size).limit(size)
    orders = (await db.execute(query)).scalars().all()

    items = []
    for o in orders:
        items.append(OrderListOut(
            id=o.id,
            order_number=o.order_number,
            status=o.status,
            payment_status=o.payment_status,
            total=o.total,
            created_at=o.created_at,
            customer=o.customer,
            item_count=len(o.items),
            shipping_address=o.shipping_address,
            phone=o.phone,
            tracking_code=o.tracking_code,
            items=o.items,
        ))

    return PaginatedOrders(items=items, total=total, page=page, size=size, pages=math.ceil(total / size) if total else 1)



@router.post("", response_model=OrderOut, status_code=201)
async def create_order(
    body: OrderCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    # Check subscription plan order quota
    from datetime import timedelta
    from app.api.v1.billing import PLANS_CATALOG
    matching_plan = next((p for p in PLANS_CATALOG if p["id"] == (workspace.plan or "free")), PLANS_CATALOG[0])
    max_orders = matching_plan.get("max_orders", 100)
    if max_orders < 999999:
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        cnt_res = await db.execute(
            select(func.count(Order.id)).where(
                Order.workspace_id == workspace.id,
                Order.created_at >= thirty_days_ago,
            )
        )
        current_monthly_orders = cnt_res.scalar() or 0
        if current_monthly_orders >= max_orders:
            raise HTTPException(
                status_code=403,
                detail=f"سقف ماهانه ثبت سفارش برای پلن {matching_plan['name']} ({max_orders} سفارش) تکمیل شده است. لطفاً برای ثبت سفارشات بیشتر، اشتراک خود را ارتقا دهید."
            )

    # Validate customer
    cust_r = await db.execute(
        select(Customer).where(Customer.id == body.customer_id, Customer.workspace_id == workspace.id)
    )
    if not cust_r.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="مشتری یافت نشد")

    order_number = await OrderService.generate_order_number(db)
    subtotal = Decimal("0")
    order_items_data = []

    for item_in in body.items:
        # Get variant
        var_r = await db.execute(
            select(ProductVariant).where(
                ProductVariant.id == item_in.variant_id,
                ProductVariant.workspace_id == workspace.id,
            )
        )
        variant = var_r.scalar_one_or_none()
        if not variant:
            raise HTTPException(status_code=404, detail=f"واریانت {item_in.variant_id} یافت نشد")

        # Get product for snapshot
        prod_r = await db.execute(select(Product).where(Product.id == variant.product_id))
        prod = prod_r.scalar_one_or_none()

        line_total = item_in.unit_price * item_in.quantity
        subtotal += line_total

        order_items_data.append({
            "variant_id": item_in.variant_id,
            "quantity": item_in.quantity,
            "unit_price": item_in.unit_price,
            "subtotal": line_total,
            "product_snapshot": {
                "product_name": prod.name if prod else "",
                "product_sku": prod.sku if prod else "",
                "color": variant.color,
                "size": variant.size,
            },
        })

    discount = body.discount_amount or Decimal("0")
    shipping = body.shipping_fee or Decimal("0")
    total = subtotal - discount + shipping

    order = Order(
        workspace_id=workspace.id,
        customer_id=body.customer_id,
        order_number=order_number,
        subtotal=subtotal,
        discount_amount=discount,
        shipping_fee=shipping,
        total=total,
        shipping_address=body.shipping_address,
        phone=body.phone,
        notes=body.notes,
        created_by=current_user.id,
    )
    db.add(order)
    await db.flush()

    # Create items and reserve inventory
    for item_data in order_items_data:
        oi = OrderItem(
            order_id=order.id,
            variant_id=item_data["variant_id"],
            product_snapshot=item_data["product_snapshot"],
            quantity=item_data["quantity"],
            unit_price=item_data["unit_price"],
            subtotal=item_data["subtotal"],
        )
        db.add(oi)

        # Reserve inventory
        await InventoryService.reserve(
            db=db,
            variant_id=item_data["variant_id"],
            workspace_id=workspace.id,
            quantity=item_data["quantity"],
            reference_type="order",
            reference_id=order.id,
            created_by=current_user.id,
        )

    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=current_user.id,
        action="order_created",
        entity_type="order",
        entity_id=order.id,
        description=f"سفارش {order_number} ایجاد شد",
    )

    await db.commit()
    return await _load_order(db, order.id, workspace.id)


# ========================================================
# Bulk Postal Tracking & Abandoned Carts Recovery
# ========================================================

class BulkTrackingItem(BaseModel):
    order_number: Optional[str] = None
    order_id: Optional[str] = None
    tracking_code: str
    shipping_carrier: Optional[str] = "شرکت ملی پست"


class BulkTrackingRequest(BaseModel):
    items: list[BulkTrackingItem]
    notify_telegram: bool = True
    notify_sms: bool = True


@router.post("/bulk-tracking-upload")
async def bulk_tracking_upload(
    body: BulkTrackingRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Bulk update tracking numbers for multiple orders and dispatch notifications.
    """
    if not body.items:
        raise HTTPException(status_code=400, detail="لیست کدهای رهگیری خالی است.")

    gateways = (workspace.settings or {}).get("gateways", {})
    sms_cfg = gateways.get("sms", {})
    tg_cfg = (workspace.settings or {}).get("telegram", {})
    bot_token = tg_cfg.get("bot_token", "")

    processed = 0
    successful = 0
    telegram_count = 0
    sms_count = 0
    errors = []

    for item in body.items:
        if not item.tracking_code or not item.tracking_code.strip():
            continue

        query = select(Order).options(selectinload(Order.customer)).where(Order.workspace_id == workspace.id)
        if item.order_id:
            query = query.where(Order.id == item.order_id)
        elif item.order_number:
            query = query.where(Order.order_number == item.order_number.strip())
        else:
            continue

        res = await db.execute(query)
        order = res.scalar_one_or_none()
        if not order:
            errors.append(f"سفارش {item.order_number or item.order_id} یافت نشد")
            continue

        processed += 1
        carrier = item.shipping_carrier or "شرکت ملی پست"
        order.tracking_code = item.tracking_code.strip()
        order.shipping_carrier = carrier
        order.shipped_at = datetime.now(timezone.utc)
        if order.status in ("new", "confirmed", "awaiting_payment", "paid", "processing"):
            order.status = "shipped"

        customer = order.customer
        customer_name = customer.full_name if customer else "مشتری عزیز"
        customer_phone = (customer.phone if customer else order.phone) or ""
        customer_chat_id = (customer.telegram_chat_id if customer else None) or ""

        # Telegram
        if body.notify_telegram and customer_chat_id and bot_token:
            tg_text = (
                f"📦 <b>سفارش شما تحویل پست شد!</b>\n\n"
                f"سلام <b>{customer_name}</b> عزیز،\n"
                f"سفارش شما با کد رهگیری <code>{order.tracking_code}</code> تحویل {carrier} گردید.\n\n"
                f"🔗 <a href='https://tracking.post.ir/?id={order.tracking_code}'>رهگیری مرسوله پست</a>"
            )
            tg_res = await TelegramBotService.send_message(bot_token=bot_token, chat_id=customer_chat_id, text=tg_text)
            if tg_res.get("success"):
                telegram_count += 1

        # SMS
        if body.notify_sms and customer_phone:
            ok, _ = await SMSService.send_tracking_sms(
                phone=customer_phone,
                customer_name=customer_name,
                order_number=order.order_number,
                tracking_code=order.tracking_code,
                carrier=carrier,
                config=sms_cfg,
            )
            if ok:
                sms_count += 1

        successful += 1
        db.add(order)

    await db.commit()
    return {
        "status": "ok",
        "total_requested": len(body.items),
        "processed": processed,
        "successful": successful,
        "telegram_dispatched": telegram_count,
        "sms_dispatched": sms_count,
        "errors": errors,
        "message": f"تعداد {successful} سفارش با موفقیت ثبت و ارسال شد. (پیامک: {sms_count} | تلگرام: {telegram_count})",
    }


class RecoverCartRequest(BaseModel):
    target_ids: list[str]
    discount_code: Optional[str] = "SAVE10"
    discount_percent: int = 10
    notify_telegram: bool = True
    notify_sms: bool = True
    custom_message: Optional[str] = None


@router.get("/abandoned-carts")
async def list_abandoned_carts(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Returns pending/abandoned checkouts and uncompleted orders for recovery campaigns.
    """
    stmt = (
        select(Order)
        .options(
            selectinload(Order.customer),
            selectinload(Order.items).selectinload(OrderItem.variant),
        )
        .where(
            Order.workspace_id == workspace.id,
            Order.status.in_(("awaiting_payment", "new")),
            Order.payment_status.in_(("pending", "requested")),
        )
        .order_by(Order.created_at.desc())
        .limit(50)
    )
    res = await db.execute(stmt)
    pending_orders = res.scalars().all()

    items = []
    now = datetime.now(timezone.utc)

    for o in pending_orders:
        created = o.created_at
        if created and created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        elapsed_hours = int((now - created).total_seconds() / 3600) if created else 0

        # Summary of items
        item_names = [it.variant.name if it.variant else "محصول" for it in o.items]
        summary_text = "، ".join(item_names[:3]) + ("..." if len(item_names) > 3 else "")

        items.append({
            "id": o.id,
            "type": "order",
            "order_number": o.order_number,
            "customer_id": o.customer_id,
            "customer_name": o.customer.full_name if o.customer else "مشتری",
            "phone": (o.customer.phone if o.customer else o.phone) or "",
            "telegram_username": o.customer.telegram_username if o.customer else None,
            "telegram_chat_id": o.customer.telegram_chat_id if o.customer else None,
            "total_amount": float(o.total),
            "created_at": o.created_at.isoformat() if o.created_at else "",
            "elapsed_hours": elapsed_hours,
            "items_count": len(o.items),
            "items_summary": summary_text or "سفارش ثبت‌شده",
        })

    return {
        "items": items,
        "total": len(items),
        "total_abandoned_value": sum(it["total_amount"] for it in items),
    }


@router.post("/abandoned-carts/recover")
async def recover_abandoned_carts(
    body: RecoverCartRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Dispatches automated recovery messages via Telegram and/or SMS with special discount.
    """
    if not body.target_ids:
        raise HTTPException(status_code=400, detail="هیچ سبد یا سفارشی برای بازیابی انتخاب نشده است.")

    gateways = (workspace.settings or {}).get("gateways", {})
    sms_cfg = gateways.get("sms", {})
    tg_cfg = (workspace.settings or {}).get("telegram", {})
    bot_token = tg_cfg.get("bot_token", "")

    stmt = (
        select(Order)
        .options(selectinload(Order.customer))
        .where(
            Order.id.in_(body.target_ids),
            Order.workspace_id == workspace.id,
        )
    )
    res = await db.execute(stmt)
    orders = res.scalars().all()

    telegram_count = 0
    sms_count = 0

    for o in orders:
        customer = o.customer
        customer_name = customer.full_name if customer else "مشتری عزیز"
        phone = (customer.phone if customer else o.phone) or ""
        chat_id = (customer.telegram_chat_id if customer else None) or ""
        formatted_total = f"{int(o.total):,}"

        # 1. Telegram
        if body.notify_telegram and chat_id and bot_token:
            tg_text = (
                f"🌸 <b>سلام {customer_name} عزیز،</b>\n\n"
                f"سفارش شما به مبلغ <b>{formatted_total} تومان</b> در انتظار تکمیل و ثبت نهایی است.\n"
                f"🎁 برای قدردانی از همراهی شما، یک تخفیف ویژه <b>{body.discount_percent}٪</b> با کد تخفیف <code>{body.discount_code}</code> برای شما فعال شد!\n\n"
                f"جهت تکمیل سفارش و ارسال بسته، کافیست از همینجا پاسخ دهید یا سفارش خود را نهایی کنید."
            )
            tg_res = await TelegramBotService.send_message(bot_token=bot_token, chat_id=chat_id, text=tg_text)
            if tg_res.get("success"):
                telegram_count += 1

        # 2. SMS
        if body.notify_sms and phone:
            ok, _ = await SMSService.send_abandoned_cart_sms(
                phone=phone,
                customer_name=customer_name,
                total_formatted=formatted_total,
                discount_code=body.discount_code or "SAVE10",
                discount_percent=body.discount_percent,
                store_name=workspace.name or "CommerceFlow",
                config=sms_cfg,
            )
            if ok:
                sms_count += 1

        await ActivityService.log(
            db=db,
            workspace_id=workspace.id,
            user_id=current_user.id,
            action="cart_recovery_sent",
            entity_type="order",
            entity_id=o.id,
            description=f"پیام یادآوری سبد خرید رها شده با تخفیف {body.discount_percent}٪ ارسال شد.",
        )

    await db.commit()
    return {
        "status": "ok",
        "recovered_count": len(orders),
        "telegram_dispatched": telegram_count,
        "sms_dispatched": sms_count,
        "message": f"کمپین بازیابی برای {len(orders)} سبد خرید ارسال شد (پیامک: {sms_count} | تلگرام: {telegram_count})",
    }


async def _load_order(db: AsyncSession, order_id: str, workspace_id: str) -> Order:
    result = await db.execute(
        select(Order)
        .options(
            selectinload(Order.customer),
            selectinload(Order.items).selectinload(OrderItem.variant),
            selectinload(Order.payments),
        )
        .where(Order.id == order_id, Order.workspace_id == workspace_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="سفارش یافت نشد")
    return order


@router.get("/{order_id}", response_model=OrderOut)
async def get_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    return await _load_order(db, order_id, workspace.id)


@router.put("/{order_id}/status", response_model=OrderOut)
async def change_order_status(
    order_id: str,
    body: OrderStatusUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Order)
        .options(
            selectinload(Order.items),
            selectinload(Order.customer),
            selectinload(Order.payments),
        )
        .where(Order.id == order_id, Order.workspace_id == workspace.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="سفارش یافت نشد")

    order = await OrderService.change_status(
        db=db,
        order=order,
        new_status=body.status,
        workspace_id=workspace.id,
        user_id=current_user.id,
        tracking_code=body.tracking_code,
        shipping_carrier=body.shipping_carrier,
        notes=body.notes,
    )
    await db.commit()
    return await _load_order(db, order.id, workspace.id)


@router.post("/{order_id}/payment")
async def add_payment(
    order_id: str,
    body: PaymentCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Order).where(Order.id == order_id, Order.workspace_id == workspace.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="سفارش یافت نشد")

    payment = Payment(
        workspace_id=workspace.id,
        order_id=order.id,
        amount=body.amount,
        method=body.method,
        reference_number=body.reference_number,
        status="pending",
    )
    db.add(payment)

    # Update order payment status to requested
    if order.payment_status == "pending":
        order.payment_status = "requested"
        db.add(order)

    await db.commit()
    await db.refresh(payment)
    return payment


@router.post("/{order_id}/confirm-payment")
async def confirm_payment(
    order_id: str,
    payment_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Order).where(Order.id == order_id, Order.workspace_id == workspace.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="سفارش یافت نشد")

    pay_r = await db.execute(select(Payment).where(Payment.id == payment_id, Payment.order_id == order_id))
    payment = pay_r.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="پرداخت یافت نشد")

    payment.status = "confirmed"
    payment.confirmed_at = datetime.now(timezone.utc)
    payment.confirmed_by = current_user.id
    db.add(payment)

    # Transition order to paid
    order = await OrderService.change_status(
        db=db, order=order, new_status="paid",
        workspace_id=workspace.id, user_id=current_user.id,
    )

    await db.commit()
    return {"message": "پرداخت تأیید شد"}


class RejectReceiptBody(BaseModel):
    reason: Optional[str] = "عدم تطابق فیش واریزی با فاکتور"


@router.post("/{order_id}/verify-receipt/{payment_id}")
async def verify_receipt(
    order_id: str,
    payment_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Re-analyze receipt via AI OCR engine and update metadata."""
    result = await db.execute(
        select(Order).where(Order.id == order_id, Order.workspace_id == workspace.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="سفارش یافت نشد")

    pay_r = await db.execute(select(Payment).where(Payment.id == payment_id, Payment.order_id == order_id))
    payment = pay_r.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="پرداخت یافت نشد")

    from app.services.ocr_service import ReceiptOCRService
    ocr_res = await ReceiptOCRService.analyze_receipt(
        db=db,
        workspace_id=workspace.id,
        current_order=order,
        receipt_text=f"شماره پیگیری: {payment.reference_number}\nمبلغ: {payment.amount}",
        image_data=payment.proof_image,
    )
    payment.ocr_data = ocr_res
    db.add(payment)
    await db.commit()
    await db.refresh(payment)
    return {"message": "تحلیل مجدد فیش انجام شد", "ocr_data": ocr_res}


@router.post("/{order_id}/reject-receipt/{payment_id}")
async def reject_receipt(
    order_id: str,
    payment_id: str,
    body: RejectReceiptBody = RejectReceiptBody(),
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Reject invalid or fraudulent bank receipt."""
    result = await db.execute(
        select(Order).where(Order.id == order_id, Order.workspace_id == workspace.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="سفارش یافت نشد")

    pay_r = await db.execute(select(Payment).where(Payment.id == payment_id, Payment.order_id == order_id))
    payment = pay_r.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="پرداخت یافت نشد")

    payment.status = "rejected"
    db.add(payment)

    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=current_user.id,
        action="receipt_rejected",
        entity_type="order",
        entity_id=order.id,
        description=f"فیش واریزی با کد {payment.reference_number or '-'} رد شد. دلیل: {body.reason}",
    )
    await db.commit()
    return {"message": "فیش واریزی با موفقیت رد شد"}


@router.get("/{order_id}/timeline")
async def order_timeline(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    from app.models.activity import ActivityLog
    result = await db.execute(
        select(Order).where(Order.id == order_id, Order.workspace_id == workspace.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="سفارش یافت نشد")

    act_r = await db.execute(
        select(ActivityLog).where(
            ActivityLog.entity_type == "order",
            ActivityLog.entity_id == order_id,
        ).order_by(ActivityLog.created_at.asc())
    )
    events = [
        {
            "action": a.action,
            "description": a.description,
            "old_value": a.old_value,
            "new_value": a.new_value,
            "created_at": a.created_at.isoformat(),
        }
        for a in act_r.scalars().all()
    ]
    return {"order_id": order_id, "events": events}


@router.post("/bulk-status")
async def bulk_change_order_status(
    body: BulkOrderStatusUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    if not body.order_ids:
        return {"updated_count": 0, "message": "هیچ سفارشی انتخاب نشده است"}

    stmt = select(Order).options(
        selectinload(Order.items),
        selectinload(Order.customer),
        selectinload(Order.payments),
    ).where(
        Order.id.in_(body.order_ids),
        Order.workspace_id == workspace.id
    )
    result = await db.execute(stmt)
    orders = result.scalars().all()

    updated = []
    for order in orders:
        try:
            await OrderService.change_status(
                db=db,
                order=order,
                new_status=body.status,
                workspace_id=workspace.id,
                user_id=current_user.id,
                shipping_carrier=body.shipping_carrier,
                notes=body.notes or "به‌روزرسانی دسته‌جمعی وضعیت پس از چاپ برچسب پستی",
            )
            updated.append(order.id)
        except Exception:
            # If transition not permitted, skip gracefully
            pass

    await db.commit()
    return {
        "updated_count": len(updated),
        "total_requested": len(body.order_ids),
        "message": f"وضعیت {len(updated)} سفارش با موفقیت به «{body.status}» تغییر یافت.",
    }


# ========================================================
# Postal Tracking Dispatch & Bulk Upload (Telegram + SMS)
# ========================================================

class DispatchTrackingRequest(BaseModel):
    tracking_code: str
    shipping_carrier: Optional[str] = "شرکت ملی پست"
    notify_telegram: bool = True
    notify_sms: bool = True


@router.post("/{order_id}/dispatch-tracking")
async def dispatch_order_tracking(
    order_id: str,
    body: DispatchTrackingRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Assigns tracking code to the order, updates status to 'shipped',
    and dispatches notifications via Telegram and/or SMS.
    """
    stmt = (
        select(Order)
        .options(selectinload(Order.customer))
        .where(Order.id == order_id, Order.workspace_id == workspace.id)
    )
    result = await db.execute(stmt)
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="سفارش یافت نشد")

    tracking_clean = body.tracking_code.strip()
    if not tracking_clean:
        raise HTTPException(status_code=400, detail="کد رهگیری پستی الزامی است")

    carrier = body.shipping_carrier or "شرکت ملی پست"
    order.tracking_code = tracking_clean
    order.shipping_carrier = carrier
    order.shipped_at = datetime.now(timezone.utc)

    # Transition status to shipped if applicable
    if order.status in ("new", "confirmed", "awaiting_payment", "paid", "processing"):
        order.status = "shipped"

    customer = order.customer
    customer_name = customer.full_name if customer else "مشتری عزیز"
    customer_phone = (customer.phone if customer else order.phone) or ""
    customer_chat_id = (customer.telegram_chat_id if customer else None) or ""

    telegram_sent = False
    telegram_note = ""
    sms_sent = False
    sms_note = ""

    tg_cfg = (workspace.settings or {}).get("telegram", {})
    bot_token = tg_cfg.get("bot_token", "")

    # 1. Dispatch Telegram
    if body.notify_telegram and customer_chat_id and bot_token:
        tg_text = (
            f"📦 <b>سفارش شما تحویل پست شد!</b>\n\n"
            f"سلام <b>{customer_name}</b> عزیز،\n"
            f"سفارش شماره <code>{order.order_number}</code> تحویل مامور {carrier} گردید.\n\n"
            f"📮 <b>کد رهگیری پستی شما:</b>\n<code>{tracking_clean}</code>\n\n"
            f"🔗 <a href='https://tracking.post.ir/?id={tracking_clean}'>سامانه رهگیری مرسولات پست</a>"
        )
        tg_res = await TelegramBotService.send_message(
            bot_token=bot_token,
            chat_id=customer_chat_id,
            text=tg_text,
            parse_mode="HTML",
        )
        telegram_sent = tg_res.get("success", False)
        telegram_note = "پیام تلگرام ارسال شد" if telegram_sent else tg_res.get("error", "ارسال تلگرام ناموفق")

    # 2. Dispatch SMS
    gateways = (workspace.settings or {}).get("gateways", {})
    sms_cfg = gateways.get("sms", {})
    if body.notify_sms and customer_phone:
        ok, msg = await SMSService.send_tracking_sms(
            phone=customer_phone,
            customer_name=customer_name,
            order_number=order.order_number,
            tracking_code=tracking_clean,
            carrier=carrier,
            config=sms_cfg,
        )
        sms_sent = ok
        sms_note = msg

    # Log Activity
    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=current_user.id,
        action="order_tracking_dispatched",
        entity_type="order",
        entity_id=order.id,
        description=f"کد رهگیری {tracking_clean} ثبت و به مشتری اعلان شد (تلگرام: {telegram_sent} | پیامک: {sms_sent})",
    )

    db.add(order)
    await db.commit()
    await db.refresh(order)

    return {
        "status": "ok",
        "order_id": order.id,
        "order_number": order.order_number,
        "tracking_code": tracking_clean,
        "telegram_sent": telegram_sent,
        "telegram_note": telegram_note,
        "sms_sent": sms_sent,
        "sms_note": sms_note,
        "message": f"کد رهگیری با موفقیت ثبت شد. (پیامک: {'ارسال شد' if sms_sent else 'ارسال نشد'} | تلگرام: {'ارسال شد' if telegram_sent else 'ارسال نشد'})",
    }

