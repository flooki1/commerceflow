from datetime import datetime
from typing import Optional
from sqlalchemy import String, Boolean, DateTime, ForeignKey, JSON, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import BaseModel


class Workspace(BaseModel):
    __tablename__ = "workspaces"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    plan: Mapped[str] = mapped_column(String(50), default="free")  # free, pro, enterprise
    owner_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    instagram_username: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    instagram_connected: Mapped[bool] = mapped_column(Boolean, default=False)
    settings: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    plan_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    members = relationship("TeamMember", back_populates="workspace", lazy="selectin")

    @property
    def instagram_config(self) -> dict:
        cfg = (self.settings or {}).get("instagram", {})
        return {
            "connected": self.instagram_connected,
            "username": self.instagram_username or cfg.get("username", "boutique_demo"),
            "auto_reply_comments": cfg.get("auto_reply_comments", True),
            "auto_order_link": cfg.get("auto_order_link", True),
            "delay_seconds": cfg.get("delay_seconds", 2),
            **cfg,
        }

    @property
    def telegram_config(self) -> dict:
        cfg = (self.settings or {}).get("telegram", {})
        safe_cfg = {k: v for k, v in cfg.items() if k not in ("userbot_session", "userbot_temp_session")}
        return {
            "bot_enabled": safe_cfg.get("bot_enabled", False),
            "bot_token": safe_cfg.get("bot_token", ""),
            "bot_username": safe_cfg.get("bot_username", ""),
            "bot_title": safe_cfg.get("bot_title", ""),
            "webhook_verified": safe_cfg.get("webhook_verified", False),
            "welcome_message": safe_cfg.get(
                "welcome_message",
                "سلام! 🌸 به فروشگاه ما خوش آمدید.\nبرای مشاهده کاتالوگ و ثبت سفارش از دکمه‌های زیر استفاده کنید:"
            ),
            "catalog_enabled": safe_cfg.get("catalog_enabled", True),
            "tracking_enabled": safe_cfg.get("tracking_enabled", True),
            "userbot_enabled": safe_cfg.get("userbot_enabled", False),
            "userbot_phone": safe_cfg.get("userbot_phone", ""),
            "userbot_connected": safe_cfg.get("userbot_connected", False),
            "userbot_status": safe_cfg.get("userbot_status", "disconnected"),
            "userbot_user_id": safe_cfg.get("userbot_user_id"),
            "userbot_username": safe_cfg.get("userbot_username", ""),
            "userbot_first_name": safe_cfg.get("userbot_first_name", ""),
            "userbot_auto_reply": safe_cfg.get("userbot_auto_reply", True),
            "userbot_welcome_message": safe_cfg.get(
                "userbot_welcome_message",
                "سلام و درود! پیام شما دریافت شد. همکاران ما به زودی پاسخگوی شما خواهند بود. در صورت تمایل می‌توانید کاتالوگ را بررسی کنید."
            ),
            "channel_id": safe_cfg.get("channel_id", ""),
            "channel_auto_post": safe_cfg.get("channel_auto_post", False),
            "admin_chat_id": safe_cfg.get("admin_chat_id", ""),
            "notify_admin_new_order": safe_cfg.get("notify_admin_new_order", True),
            "notify_admin_receipt": safe_cfg.get("notify_admin_receipt", True),
            "notify_admin_support": safe_cfg.get("notify_admin_support", True),
            "faq_shipping": safe_cfg.get(
                "faq_shipping",
                "📦 ارسال سفارش‌ها به سراسر کشور با پست پیشتاز و تیپاکس انجام می‌شود.\nمدت زمان تحویل: ۲ الی ۴ روز کاری\nهزینه ارسال: طبق تعرفه رسمی پست"
            ),
            "faq_returns": safe_cfg.get(
                "faq_returns",
                "🔄 امکان تعویض سایز یا مدل تا ۴۸ ساعت پس از تحویل کالا، در صورت عدم استفاده و حفظ برچسب کالا وجود دارد."
            ),
            "faq_sizes": safe_cfg.get(
                "faq_sizes",
                "📏 تمامی کارها دارای جدول اندازه‌گیری دقیق بر حسب سانتی‌متر هستند. جهت راهنمایی دقیق می‌توانید قد و وزن خود را به پشتیبانی ارسال نمایید."
            ),
            "faq_contact": safe_cfg.get(
                "faq_contact",
                "📞 پشتیبانی تلفنی و واتساپ: روزهای کاری از ساعت ۹ الی ۱۸\nپاسخگویی در تلگرام: ۲۴ ساعته"
            ),
            "webapp_enabled": safe_cfg.get("webapp_enabled", True),
            "webapp_url": safe_cfg.get("webapp_url", ""),
            **safe_cfg,
        }

    @property
    def days_remaining(self) -> int:
        if not self.plan_expires_at:
            return 14  # Default trial
        now = datetime.now(self.plan_expires_at.tzinfo) if self.plan_expires_at.tzinfo else datetime.utcnow()
        delta = self.plan_expires_at - now
        return max(0, delta.days)

    @property
    def is_subscription_active(self) -> bool:
        if self.plan == "enterprise":
            return True
        if self.plan_expires_at is None:
            return True
        now = datetime.now(self.plan_expires_at.tzinfo) if self.plan_expires_at.tzinfo else datetime.utcnow()
        return self.plan_expires_at > now


class TeamMember(BaseModel):
    __tablename__ = "team_members"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    role: Mapped[str] = mapped_column(String(50), default="sales")
    # roles: owner, admin, manager, sales, support, warehouse
    permissions: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    invited_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    joined_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    workspace = relationship("Workspace", back_populates="members")
    user = relationship("User", back_populates="team_memberships")
