from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel


class CouponCreate(BaseModel):
    code: str
    description: Optional[str] = None
    discount_type: str = "percent"  # 'percent' (درصدی) or 'fixed' (مبلغ ثابت)
    discount_value: Decimal
    min_subtotal: Decimal = Decimal("0")
    max_discount: Optional[Decimal] = None
    usage_limit: Optional[int] = None
    starts_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    is_active: bool = True


class CouponUpdate(BaseModel):
    code: Optional[str] = None
    description: Optional[str] = None
    discount_type: Optional[str] = None
    discount_value: Optional[Decimal] = None
    min_subtotal: Optional[Decimal] = None
    max_discount: Optional[Decimal] = None
    usage_limit: Optional[int] = None
    starts_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    is_active: Optional[bool] = None


class CouponOut(BaseModel):
    id: str
    workspace_id: str
    code: str
    description: Optional[str]
    discount_type: str
    discount_value: Decimal
    min_subtotal: Decimal
    max_discount: Optional[Decimal]
    usage_limit: Optional[int]
    used_count: int
    starts_at: Optional[datetime]
    expires_at: Optional[datetime]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CouponValidateRequest(BaseModel):
    code: str
    subtotal: Decimal
    workspace_slug: Optional[str] = None


class CouponValidateResponse(BaseModel):
    valid: bool
    message: str
    code: Optional[str] = None
    discount_type: Optional[str] = None
    discount_value: Optional[Decimal] = None
    calculated_discount: Decimal = Decimal("0")
