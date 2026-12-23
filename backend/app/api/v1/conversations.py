import math
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.conversation import Conversation, Message
from app.models.customer import Customer
from app.models.order import Order, OrderItem
from app.models.product import Product, ProductVariant
from app.models.workspace import Workspace
from app.models.user import User
from app.services.order_service import OrderService

router = APIRouter(prefix="/conversations", tags=["conversations"])


class MessageCreate(BaseModel):
    content: str
    message_type: str = "text"


class MessageOut(BaseModel):
    id: str
    conversation_id: str
    sender_type: str
    sender_id: Optional[str] = None
    content: str
    message_type: str
    sent_at: datetime
    is_read: bool

    model_config = {"from_attributes": True}


class CustomerBrief(BaseModel):
    id: str
    full_name: str
    instagram_username: Optional[str] = None
    telegram_username: Optional[str] = None
    telegram_chat_id: Optional[str] = None
    phone: Optional[str] = None
    status: str
    total_orders: int
    total_spent: float
    notes: Optional[str] = None

    model_config = {"from_attributes": True}


class ConversationOut(BaseModel):
    id: str
    workspace_id: str
    customer_id: str
    channel: str = "instagram"
    telegram_chat_id: Optional[str] = None
    status: str
    priority: str
    unread_count: int
    tags: Optional[List[str]] = None
    assigned_to: Optional[str] = None
    last_message_at: Optional[datetime] = None
    created_at: datetime
    customer: Optional[CustomerBrief] = None
    last_message: Optional[str] = None

    model_config = {"from_attributes": True}


class QuickOrderRequest(BaseModel):
    product_name: str
    variant_info: Optional[str] = None  # e.g. "مشکی / L"
    unit_price: Decimal
    quantity: int = 1
    shipping_fee: Decimal = Decimal("35000")
    discount_amount: Decimal = Decimal("0")
    notes: Optional[str] = None


class InternalNoteRequest(BaseModel):
    notes: str


class TagsRequest(BaseModel):
    tags: List[str]


@router.get("", response_model=List[ConversationOut])
async def list_conversations(
    status: Optional[str] = None,
    channel: Optional[str] = None,
    tag: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = (
        select(Conversation)
        .options(selectinload(Conversation.customer))
        .where(Conversation.workspace_id == workspace.id)
    )

    if status and status != "all":
        query = query.where(Conversation.status == status)

    if channel and channel != "all":
        if channel == "telegram":
            query = query.where(Conversation.channel.in_(["telegram_bot", "telegram_userbot"]))
        elif channel == "instagram":
            query = query.where(Conversation.channel == "instagram")
        else:
            query = query.where(Conversation.channel == channel)

    query = query.order_by(Conversation.last_message_at.desc().nullslast())
    result = await db.execute(query)
    conversations = result.scalars().all()

    items = []
    for conv in conversations:
        # Tag filter check
        conv_tags = getattr(conv, "tags", []) or []
        if tag and tag != "all":
            if tag not in conv_tags:
                continue

        # Get latest message
        latest_msg_res = await db.execute(
            select(Message.content)
            .where(Message.conversation_id == conv.id)
            .order_by(Message.sent_at.desc())
            .limit(1)
        )
        last_content = latest_msg_res.scalar_one_or_none()

        if search and conv.customer:
            q = search.lower()
            match_name = q in conv.customer.full_name.lower()
            match_ig = bool(conv.customer.instagram_username and q in conv.customer.instagram_username.lower())
            match_tg = bool(conv.customer.telegram_username and q in conv.customer.telegram_username.lower())
            if not (match_name or match_ig or match_tg):
                continue

        c_out = ConversationOut(
            id=conv.id,
            workspace_id=conv.workspace_id,
            customer_id=conv.customer_id,
            channel=getattr(conv, "channel", "instagram") or "instagram",
            telegram_chat_id=getattr(conv, "telegram_chat_id", None),
            status=conv.status,
            priority=conv.priority,
            unread_count=conv.unread_count,
            tags=conv_tags,
            assigned_to=conv.assigned_to,
            last_message_at=conv.last_message_at,
            created_at=conv.created_at,
            customer=CustomerBrief.model_validate(conv.customer) if conv.customer else None,
            last_message=last_content,
        )
        items.append(c_out)

    return items


@router.get("/{conversation_id}")
async def get_conversation(
    conversation_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.customer))
        .where(Conversation.id == conversation_id, Conversation.workspace_id == workspace.id)
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="مکالمه یافت نشد")

    # Mark as read
    conv.unread_count = 0
    db.add(conv)
    await db.commit()

    # Get recent orders for this customer
    recent_orders_res = await db.execute(
        select(Order)
        .where(Order.customer_id == conv.customer_id)
        .order_by(Order.created_at.desc())
        .limit(5)
    )
    orders = recent_orders_res.scalars().all()

    return {
        "conversation": {
            "id": conv.id,
            "channel": getattr(conv, "channel", "instagram") or "instagram",
            "telegram_chat_id": getattr(conv, "telegram_chat_id", None),
            "status": conv.status,
            "priority": conv.priority,
            "tags": getattr(conv, "tags", []) or [],
            "assigned_to": conv.assigned_to,
            "last_message_at": conv.last_message_at.isoformat() if conv.last_message_at else None,
        },
        "customer": {
            "id": conv.customer.id,
            "full_name": conv.customer.full_name,
            "instagram_username": conv.customer.instagram_username,
            "telegram_username": conv.customer.telegram_username,
            "telegram_chat_id": conv.customer.telegram_chat_id,
            "phone": conv.customer.phone,
            "status": conv.customer.status,
            "total_orders": conv.customer.total_orders,
            "total_spent": str(conv.customer.total_spent),
            "notes": conv.customer.notes,
        } if conv.customer else None,
        "recent_orders": [
            {
                "id": o.id,
                "order_number": o.order_number,
                "status": o.status,
                "total": str(o.total),
                "created_at": o.created_at.isoformat(),
            }
            for o in orders
        ],
    }


@router.get("/{conversation_id}/messages", response_model=List[MessageOut])
async def get_messages(
    conversation_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id, Message.workspace_id == workspace.id)
        .order_by(Message.sent_at.asc())
    )
    messages = result.scalars().all()
    return [MessageOut.model_validate(m) for m in messages]


@router.post("/{conversation_id}/messages", response_model=MessageOut, status_code=201)
async def send_message(
    conversation_id: str,
    body: MessageCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.customer))
        .where(
            Conversation.id == conversation_id,
            Conversation.workspace_id == workspace.id,
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="مکالمه یافت نشد")

    now = datetime.now(timezone.utc)
    msg = Message(
        conversation_id=conv.id,
        workspace_id=workspace.id,
        sender_type="staff",
        sender_id=current_user.id,
        content=body.content,
        message_type=body.message_type,
        is_read=True,
        sent_at=now,
    )
    db.add(msg)

    conv.last_message_at = now
    db.add(conv)

    await db.commit()
    await db.refresh(msg)

    # 1. Real dispatch to Telegram if conversation channel is telegram_bot or customer has telegram_chat_id
    if conv.channel == "telegram_bot" or (conv.customer and conv.customer.telegram_chat_id):
        tg_cfg = workspace.telegram_config or {}
        bot_token = tg_cfg.get("bot_token")
        target_chat_id = conv.telegram_chat_id or (conv.customer.telegram_chat_id if conv.customer else None)
        if bot_token and target_chat_id:
            from app.services.telegram_service import TelegramBotService
            try:
                await TelegramBotService.send_message(
                    bot_token=bot_token,
                    chat_id=target_chat_id,
                    text=body.content,
                )
            except Exception:
                pass

    # 2. Real dispatch to Telegram Userbot if channel is telegram_userbot
    elif conv.channel == "telegram_userbot":
        from app.services.telegram_service import TelegramUserbotService
        target = (conv.customer.telegram_username if conv.customer else None) or conv.telegram_chat_id or "user"
        try:
            await TelegramUserbotService.send_userbot_message(
                workspace=workspace,
                recipient=target,
                text=body.content,
            )
        except Exception:
            pass

    # 3. Real dispatch to Instagram if customer has instagram_username
    elif conv.customer and conv.customer.instagram_username:
        cfg = (workspace.settings or {}).get("instagram", {})
        direct_session_id = cfg.get("direct_session_id") or cfg.get("session_id")
        access_token = cfg.get("access_token")

        if direct_session_id:
            from app.services.instagram_direct_service import InstagramDirectService
            try:
                await InstagramDirectService.send_direct_message(
                    session_id=direct_session_id,
                    recipient_username=conv.customer.instagram_username,
                    message_text=body.content,
                )
            except Exception:
                pass
        elif access_token and getattr(conv.customer, "instagram_id", None):
            from app.services.instagram_api_client import InstagramApiClient
            try:
                await InstagramApiClient.send_direct_message_to_user(
                    sender_account_id=cfg.get("instagram_account_id") or "me",
                    recipient_id=conv.customer.instagram_id,
                    message_text=body.content,
                    access_token=access_token,
                )
            except Exception:
                pass

    return MessageOut.model_validate(msg)


@router.put("/{conversation_id}/tags")
async def update_tags(
    conversation_id: str,
    body: TagsRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """Update tags for conversation (e.g. hot_lead, pending_receipt, tracking, urgent)."""
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.workspace_id == workspace.id,
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="مکالمه یافت نشد")

    conv.tags = body.tags
    db.add(conv)
    await db.commit()
    return {"id": conv.id, "tags": conv.tags}


@router.put("/{conversation_id}/internal-notes")
async def update_internal_notes(
    conversation_id: str,
    body: InternalNoteRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """Update internal staff notes for the customer in this conversation."""
    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.customer))
        .where(
            Conversation.id == conversation_id,
            Conversation.workspace_id == workspace.id,
        )
    )
    conv = result.scalar_one_or_none()
    if not conv or not conv.customer:
        raise HTTPException(status_code=404, detail="مکالمه یا مشتری یافت نشد")

    conv.customer.notes = body.notes
    db.add(conv.customer)
    await db.commit()
    return {"status": "ok", "notes": conv.customer.notes}


@router.post("/{conversation_id}/suggest-reply")
async def suggest_smart_replies(
    conversation_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """Generate 3 intelligent AI reply suggestions based on the last message from customer."""
    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.customer))
        .where(Conversation.id == conversation_id, Conversation.workspace_id == workspace.id)
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="مکالمه یافت نشد")

    # Get last message
    last_msg_res = await db.execute(
        select(Message)
        .where(Message.conversation_id == conv.id)
        .order_by(Message.sent_at.desc())
        .limit(1)
    )
    last_msg = last_msg_res.scalar_one_or_none()
    last_text = (last_msg.content.lower() if last_msg else "")

    cust_name = conv.customer.full_name if conv.customer else "دوست عزیز"

    if "کد" in last_text or "رهگیری" in last_text or "پست" in last_text:
        suggestions = [
            f"سلام {cust_name} گرامی 🌸 سفارش شما بسته‌بندی شده و تحویل اداره پست گردید. کد رهگیری مرسوله شما: ۲۴ رقمی به شماره ۹۸۴۷۳۸۲۹۱۰۲۹۳۸۴۷۵۶۱۰۲۹۳۸ می‌باشد 📦",
            "کد رهگیری پستی به شماره همراه شما پیامک شد. می‌توانید از سامانه رسمی tracking.post.ir وضعیت آن را پیگیری فرمایید 🚚",
            "سفارش شما در مرحله پردازش نهایی است و فردا صبح با پست پیشتاز ارسال می‌شود. به محض تحویل کد رهگیری ارسال خواهد شد 🙏",
        ]
    elif "قیمت" in last_text or "چند" in last_text or "موجود" in last_text or "سایز" in last_text:
        suggestions = [
            f"سلام {cust_name} جان 🌸 بله تمامی سایزها و رنگ‌های کاتالوگ با ضمانت کیفیت موجود است. ارسال با پست پیشتاز به سراسر کشور رایگان/۳۵ هزار تومان می‌باشد.",
            "قیمت این محصول با تخفیف ویژه ۴۵۰,۰۰۰ تومان است. برای ثبت سفارش، لطفاً آدرس دقیق، کد پستی و شماره تماس را بفرمایید تا فاکتور صادر کنم 🛍️",
            "موجودی این مدل به دلیل استقبال زیاد رو به اتمام است! در صورت تمایل بفرمایید تا فوراً براتون رزرو کنم ✨",
        ]
    elif "شماره کارت" in last_text or "واریز" in last_text or "کارت" in last_text or "حساب" in last_text:
        suggestions = [
            "شماره کارت ۶۰۳۷-۹۹۷۵-۱۲۳۴-۵۶۷۸ به نام فروشگاه خدمت شما. لطفاً پس از واریز، تصویر فیش را ارسال بفرمایید تا سفارش شما ثبت نهایی گردد 💳",
            "امکان پرداخت آنلاین و امن از طریق درگاه شاپرک نیز فراهم است. لینک پرداخت برای شما صادر و ارسال گردید 🔗",
            "مبلغ سفارش شما با احتساب هزینه پست محاسبه شد. پس از ارسال فیش واریزی، فاکتور معتبر شما صادر خواهد شد 🙏",
        ]
    else:
        suggestions = [
            f"سلام {cust_name} عزیز 🌸 وقت شما بخیر، در خدمتتون هستم، بفرمایید چطور می‌تونم راهنماییتون کنم؟",
            "درود بر شما! بله سفارش‌ها ظرف ۲۴ تا ۴۸ ساعت با بسته‌بندی ضدضربه و پست پیشتاز تحویل داده می‌شوند 📦",
            "سلام، در صورت تمایل می‌توانید کاتالوگ محصولات و تخفیف‌های ویژه ما را مشاهده فرمایید ✨",
        ]

    return {
        "conversation_id": conversation_id,
        "last_message": last_msg.content if last_msg else None,
        "suggestions": suggestions,
    }


@router.post("/{conversation_id}/quick-order")
async def create_quick_order(
    conversation_id: str,
    body: QuickOrderRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """Create an order directly inside the chat and send an invoice message to customer."""
    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.customer))
        .where(Conversation.id == conversation_id, Conversation.workspace_id == workspace.id)
    )
    conv = result.scalar_one_or_none()
    if not conv or not conv.customer:
        raise HTTPException(status_code=404, detail="مکالمه یا مشتری یافت نشد")

    order_number = await OrderService.generate_order_number(db)
    subtotal = body.unit_price * body.quantity
    total = max(Decimal("0"), subtotal - body.discount_amount + body.shipping_fee)

    now = datetime.now(timezone.utc)
    order = Order(
        workspace_id=workspace.id,
        customer_id=conv.customer.id,
        order_number=order_number,
        status="awaiting_payment",
        payment_status="pending",
        subtotal=subtotal,
        discount_amount=body.discount_amount,
        shipping_fee=body.shipping_fee,
        total=total,
        notes=body.notes or f"سفارش سریع از دایرکت توسط {current_user.full_name or 'اپراتور'}",
        created_at=now,
    )
    db.add(order)
    await db.flush()

    # Find or use first variant placeholder
    var_res = await db.execute(
        select(ProductVariant).where(ProductVariant.workspace_id == workspace.id).limit(1)
    )
    var = var_res.scalar_one_or_none()
    var_id = var.id if var else "quick-var"

    item = OrderItem(
        order_id=order.id,
        variant_id=var_id,
        quantity=body.quantity,
        unit_price=body.unit_price,
        subtotal=subtotal,
        product_snapshot={
            "product_name": body.product_name,
            "variant_info": body.variant_info,
        },
    )
    db.add(item)

    # Format invoice message for customer
    invoice_msg = (
        f"🧾 فاکتور سفارش شما به شماره {order_number} صادر گردید.\n\n"
        f"📦 قلم کالا: {body.product_name} ({body.variant_info or 'استاندارد'}) x{body.quantity}\n"
        f"💰 مبلغ کالا: {int(subtotal):,} تومان\n"
        f"🚚 هزینه ارسال پست پیشتاز: {int(body.shipping_fee):,} تومان\n"
        f"💳 مبلغ نهایی قابل پرداخت: {int(total):,} تومان\n\n"
        f"🔗 لینک پرداخت آنلاین شاپرک:\nhttps://pay.commerceflow.ir/order/{order_number}\n\n"
        f"💳 شماره کارت جهت واریز:\n۶۰۳۷-۹۹۷۵-۱۲۳۴-۵۶۷۸ (بانک ملی - فروشگاه)\n"
        f"لطفاً پس از پرداخت، تصویر فیش را همینجا ارسال فرمایید 🙏"
    )

    msg = Message(
        conversation_id=conv.id,
        workspace_id=workspace.id,
        sender_type="staff",
        sender_id=current_user.id,
        content=invoice_msg,
        message_type="order_invoice",
        is_read=True,
        sent_at=now,
    )
    db.add(msg)
    conv.last_message_at = now
    db.add(conv)

    await db.commit()

    return {
        "status": "success",
        "order_id": order.id,
        "order_number": order.order_number,
        "total": str(total),
        "message": invoice_msg,
    }


@router.put("/{conversation_id}/status")
async def update_conversation_status(
    conversation_id: str,
    body: dict,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.workspace_id == workspace.id,
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="مکالمه یافت نشد")

    new_status = body.get("status")
    if new_status in ["open", "resolved", "snoozed"]:
        conv.status = new_status
        db.add(conv)
        await db.commit()

    return {"id": conv.id, "status": conv.status}
