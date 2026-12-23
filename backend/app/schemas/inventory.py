from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal


class InventoryItemOut(BaseModel):
    id: str
    variant_id: str
    workspace_id: str
    total_stock: int
    reserved: int
    available: int
    sold: int
    low_stock_threshold: int
    updated_at: datetime

    model_config = {"from_attributes": True}


class InventoryWithVariantOut(BaseModel):
    id: str
    variant_id: str
    total_stock: int
    reserved: int
    available: int
    sold: int
    low_stock_threshold: int
    # Variant info joined
    color: Optional[str] = None
    size: Optional[str] = None
    sku_suffix: Optional[str] = None
    # Product info joined
    product_id: str = ""
    product_name: str = ""
    product_sku: str = ""
    updated_at: datetime

    model_config = {"from_attributes": True}


class RestockRequest(BaseModel):
    variant_id: str
    quantity: int
    note: Optional[str] = None


class AdjustStockRequest(BaseModel):
    variant_id: str
    quantity: int  # positive = add, negative = remove
    note: Optional[str] = None


class InventoryTransactionOut(BaseModel):
    id: str
    variant_id: str
    type: str
    quantity: int
    reference_type: Optional[str]
    reference_id: Optional[str]
    note: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class PaginatedInventoryTransactions(BaseModel):
    items: List[InventoryTransactionOut]
    total: int
    page: int
    size: int
    pages: int
