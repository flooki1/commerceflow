from datetime import datetime, timezone
from typing import Optional, List
from sqlalchemy import String, Boolean, DateTime, ForeignKey, JSON, Text, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import BaseModel


class SupportTicket(BaseModel):
    __tablename__ = "support_tickets"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False, index=True)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    ticket_number: Mapped[str] = mapped_column(String(30), unique=True, nullable=False, index=True)

    subject: Mapped[str] = mapped_column(String(200), nullable=False)
    # category: telegram_bot, sms_gateway, instagram, payment, billing, bug, other
    category: Mapped[str] = mapped_column(String(50), default="other")
    # priority: low, normal, high, urgent
    priority: Mapped[str] = mapped_column(String(20), default="normal")
    # status: open, in_progress, answered, resolved, closed
    status: Mapped[str] = mapped_column(String(20), default="open", index=True)

    assigned_admin_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    admin_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    last_reply_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    workspace = relationship("Workspace", lazy="selectin")
    user = relationship("User", foreign_keys=[user_id], lazy="selectin")
    assigned_admin = relationship("User", foreign_keys=[assigned_admin_id], lazy="selectin")
    messages = relationship(
        "TicketMessage",
        back_populates="ticket",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="TicketMessage.created_at",
    )


class TicketMessage(BaseModel):
    __tablename__ = "ticket_messages"

    ticket_id: Mapped[str] = mapped_column(String(36), ForeignKey("support_tickets.id"), nullable=False, index=True)
    # sender_type: admin, customer, system
    sender_type: Mapped[str] = mapped_column(String(20), default="customer")
    sender_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    sender_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_internal_note: Mapped[bool] = mapped_column(Boolean, default=False)
    attachments: Mapped[Optional[list]] = mapped_column(JSON, nullable=True, default=list)

    # Relationships
    ticket = relationship("SupportTicket", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id], lazy="selectin")
