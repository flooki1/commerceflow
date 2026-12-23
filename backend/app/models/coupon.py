from datetime import datetime
from decimal import Decimal
from typing import Optional
from sqlalchemy import String, Boolean, DateTime, ForeignKey, Numeric, Integer
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import BaseModel


class Coupon(BaseModel):
    __tablename__ = "coupons"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # discount_type: 'percent' (درصدی) or 'fixed' (مبلغ ثابت به تومان)
    discount_type: Mapped[str] = mapped_column(String(20), default="percent", nullable=False)
    discount_value: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)

    # Minimum order subtotal required to apply this coupon
    min_subtotal: Mapped[Decimal] = mapped_column(Numeric(15, 2), default=0, nullable=False)
    # Maximum discount amount for percentage coupons
    max_discount: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)

    # Usage limits
    usage_limit: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    used_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Validity
    starts_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
