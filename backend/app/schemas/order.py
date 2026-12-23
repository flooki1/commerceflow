from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime
from decimal import Decimal


class OrderItemCreate(BaseModel):
    variant_id: str
    quantity: int
    unit_price: Decimal


class OrderCreate(BaseModel):
    customer_id: str
    items: List[OrderItemCreate]
    shipping_address: Optional[Dict[str, Any]] = None
    phone: Optional[str] = None
    notes: Optional[str] = None
    discount_amount: Optional[Decimal] = Decimal("0")
    shipping_fee: Optional[Decimal] = Decimal("0")


class OrderStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None
    tracking_code: Optional[str] = None
    shipping_carrier: Optional[str] = None


class PaymentCreate(BaseModel):
    amount: Decimal
    method: str = "bank_transfer"
    reference_number: Optional[str] = None
    proof_image: Optional[str] = None
    ocr_data: Optional[Dict[str, Any]] = None


class VariantSnapshotOut(BaseModel):
    id: str
    color: Optional[str]
    size: Optional[str]
    sku_suffix: Optional[str]
    model_config = {"from_attributes": True}


class OrderItemOut(BaseModel):
    id: str
    variant_id: Optional[str]
    product_snapshot: Optional[Dict[str, Any]]
    quantity: int
    unit_price: Decimal
    subtotal: Decimal
    variant: Optional[VariantSnapshotOut] = None
    model_config = {"from_attributes": True}


class CustomerBriefOut(BaseModel):
    id: str
    full_name: str
    instagram_username: Optional[str]
    phone: Optional[str]
    model_config = {"from_attributes": True}


class PaymentOut(BaseModel):
    id: str
    amount: Decimal
    method: str
    status: str
    reference_number: Optional[str] = None
    proof_image: Optional[str] = None
    ocr_data: Optional[Dict[str, Any]] = None
    confirmed_at: Optional[datetime] = None
    created_at: datetime
    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: str
    workspace_id: str
    customer_id: str
    order_number: str
    status: str
    payment_status: str
    subtotal: Decimal
    discount_amount: Decimal
    shipping_fee: Decimal
    total: Decimal
    shipping_address: Optional[Dict[str, Any]]
    phone: Optional[str]
    notes: Optional[str]
    tracking_code: Optional[str]
    shipping_carrier: Optional[str]
    paid_at: Optional[datetime]
    shipped_at: Optional[datetime]
    delivered_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    customer: Optional[CustomerBriefOut] = None
    items: List[OrderItemOut] = []
    payments: List[PaymentOut] = []

    model_config = {"from_attributes": True}


class OrderListOut(BaseModel):
    id: str
    order_number: str
    status: str
    payment_status: str
    total: Decimal
    created_at: datetime
    customer: Optional[CustomerBriefOut] = None
    item_count: int = 0
    shipping_address: Optional[Dict[str, Any]] = None
    phone: Optional[str] = None
    tracking_code: Optional[str] = None
    items: List[OrderItemOut] = []

    model_config = {"from_attributes": True}



class PaginatedOrders(BaseModel):
    items: List[OrderListOut]
    total: int
    page: int
    size: int
    pages: int


class BulkOrderStatusUpdate(BaseModel):
    order_ids: List[str]
    status: str
    shipping_carrier: Optional[str] = "شرکت ملی پست"
    notes: Optional[str] = None

