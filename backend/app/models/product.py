from decimal import Decimal
from typing import Optional
from sqlalchemy import String, Boolean, DateTime, ForeignKey, JSON, Text, Numeric, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import BaseModel


class Category(BaseModel):
    __tablename__ = "categories"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(String(100), nullable=False)
    parent_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("categories.id"), nullable=True)


class Product(BaseModel):
    __tablename__ = "products"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False, index=True)
    sku: Mapped[str] = mapped_column(String(100), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("categories.id"), nullable=True)
    brand: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    price: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    discount_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    material: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    season: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    # status: active, draft, archived
    status: Mapped[str] = mapped_column(String(20), default="active")
    images: Mapped[Optional[list]] = mapped_column(JSON, nullable=True, default=list)

    # Relationships
    variants = relationship("ProductVariant", back_populates="product", lazy="selectin", cascade="all, delete-orphan")
    category = relationship("Category", lazy="selectin")


class ProductVariant(BaseModel):
    __tablename__ = "product_variants"

    product_id: Mapped[str] = mapped_column(String(36), ForeignKey("products.id"), nullable=False)
    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False)
    color: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    size: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    sku_suffix: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    price_override: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)

    # Relationships
    product = relationship("Product", back_populates="variants")
    inventory = relationship("InventoryItem", back_populates="variant", uselist=False, lazy="selectin")
