from datetime import datetime
from typing import Optional
from sqlalchemy import String, Boolean, DateTime, ForeignKey, JSON, Text, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import BaseModel


class Conversation(BaseModel):
    __tablename__ = "conversations"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False, index=True)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customers.id"), nullable=False)
    instagram_thread_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    # channel: instagram, telegram_bot, telegram_userbot
    channel: Mapped[str] = mapped_column(String(30), default="instagram")
    telegram_chat_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    # status: open, resolved, snoozed
    status: Mapped[str] = mapped_column(String(20), default="open")
    # priority: low, normal, high, urgent
    priority: Mapped[str] = mapped_column(String(20), default="normal")
    assigned_to: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    tags: Mapped[Optional[list]] = mapped_column(JSON, nullable=True, default=list)
    unread_count: Mapped[int] = mapped_column(Integer, default=0)
    last_message_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    customer = relationship("Customer", back_populates="conversations")
    messages = relationship("Message", back_populates="conversation", lazy="dynamic",
                            order_by="Message.sent_at")
    assigned_staff = relationship("User", foreign_keys=[assigned_to], lazy="selectin")


class Message(BaseModel):
    __tablename__ = "messages"

    conversation_id: Mapped[str] = mapped_column(String(36), ForeignKey("conversations.id"), nullable=False)
    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False)
    # sender_type: customer, staff, system
    sender_type: Mapped[str] = mapped_column(String(20), nullable=False)
    sender_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    # message_type: text, image, template
    message_type: Mapped[str] = mapped_column(String(20), default="text")
    instagram_message_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    telegram_message_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    # Relationships
    conversation = relationship("Conversation", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id], lazy="selectin")


class MessageTemplate(BaseModel):
    __tablename__ = "message_templates"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    # category: greeting, product, price, size, payment, shipping, order, followup, support, marketing
    category: Mapped[str] = mapped_column(String(30), default="general")
    content: Mapped[str] = mapped_column(Text, nullable=False)
    variables: Mapped[Optional[list]] = mapped_column(JSON, nullable=True, default=list)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
