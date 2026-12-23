from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal


class CategoryCreate(BaseModel):
    name: str
    slug: Optional[str] = None
    parent_id: Optional[str] = None


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    parent_id: Optional[str] = None


class CategoryOut(BaseModel):
    id: str
    name: str
    slug: str
    parent_id: Optional[str] = None
    product_count: int = 0
    model_config = {"from_attributes": True}


class InventoryItemBrief(BaseModel):
    total_stock: int
    reserved: int
    available: int
    sold: int
    low_stock_threshold: int
    model_config = {"from_attributes": True}


class VariantOut(BaseModel):
    id: str
    color: Optional[str]
    size: Optional[str]
    sku_suffix: Optional[str]
    price_override: Optional[Decimal]
    inventory: Optional[InventoryItemBrief] = None
    model_config = {"from_attributes": True}


class VariantUpdate(BaseModel):
    color: Optional[str] = None
    size: Optional[str] = None
    sku_suffix: Optional[str] = None
    price_override: Optional[Decimal] = None
    total_stock: Optional[int] = None
    low_stock_threshold: Optional[int] = None


class ProductCreate(BaseModel):
    sku: str
    name: str
    description: Optional[str] = None
    category_id: Optional[str] = None
    brand: Optional[str] = None
    price: Decimal
    discount_price: Optional[Decimal] = None
    material: Optional[str] = None
    season: Optional[str] = None
    status: str = "active"
    images: Optional[List[str]] = []


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    brand: Optional[str] = None
    price: Optional[Decimal] = None
    discount_price: Optional[Decimal] = None
    material: Optional[str] = None
    season: Optional[str] = None
    status: Optional[str] = None
    images: Optional[List[str]] = None


class VariantCreate(BaseModel):
    color: Optional[str] = None
    size: Optional[str] = None
    sku_suffix: Optional[str] = None
    price_override: Optional[Decimal] = None
    initial_stock: int = 0
    low_stock_threshold: int = 5


class ProductOut(BaseModel):
    id: str
    workspace_id: str
    sku: str
    name: str
    description: Optional[str]
    category_id: Optional[str]
    brand: Optional[str]
    price: Decimal
    discount_price: Optional[Decimal]
    material: Optional[str]
    season: Optional[str]
    status: str
    images: Optional[List[str]] = []
    created_at: datetime
    updated_at: datetime
    variants: List[VariantOut] = []
    category: Optional[CategoryOut] = None

    model_config = {"from_attributes": True}


class ProductListOut(BaseModel):
    id: str
    sku: str
    name: str
    price: Decimal
    discount_price: Optional[Decimal]
    status: str
    brand: Optional[str] = None
    material: Optional[str] = None
    season: Optional[str] = None
    images: List[str] = []
    variant_count: int = 0
    total_stock: int = 0
    category: Optional[CategoryOut] = None

    model_config = {"from_attributes": True}


class PaginatedProducts(BaseModel):
    items: List[ProductListOut]
    total: int
    page: int
    size: int
    pages: int
