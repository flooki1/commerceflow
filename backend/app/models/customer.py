from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from sqlalchemy import String, Boolean, DateTime, ForeignKey, JSON, Text, Numeric, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import BaseModel


class Tag(BaseModel):
    __tablename__ = "tags"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    color: Mapped[str] = mapped_column(String(20), default="#6366f1")
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class CustomerTag(BaseModel):
    __tablename__ = "customer_tags"

    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customers.id"), nullable=False)
    tag_id: Mapped[str] = mapped_column(String(36), ForeignKey("tags.id"), nullable=False)


class Customer(BaseModel):
    __tablename__ = "customers"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    instagram_username: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    telegram_username: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    telegram_chat_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    postal_code: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    # Status: New, Contacted, Interested, ProductSelected, WaitingPayment, Purchased, RepeatCustomer, VIP, Inactive, Lost
    status: Mapped[str] = mapped_column(String(50), default="New", index=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Computed stats (denormalized for performance)
    total_orders: Mapped[int] = mapped_column(Integer, default=0)
    total_spent: Mapped[Decimal] = mapped_column(Numeric(15, 2), default=0)
    avg_order_value: Mapped[Decimal] = mapped_column(Numeric(15, 2), default=0)
    first_contact: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_contact: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_order_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    tags = relationship("Tag", secondary="customer_tags", lazy="selectin")
    orders = relationship("Order", back_populates="customer", lazy="dynamic")
    conversations = relationship("Conversation", back_populates="customer", lazy="dynamic")
    followups = relationship("FollowUp", back_populates="customer", lazy="dynamic")
    assigned_staff = relationship("User", foreign_keys=[assigned_to], lazy="selectin")
