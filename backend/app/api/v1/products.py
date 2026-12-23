import math
import re
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, update, delete

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.product import Product, ProductVariant, Category
from app.models.inventory import InventoryItem, InventoryTransaction
from app.models.user import User
from app.models.workspace import Workspace
from app.schemas.product import (
    ProductCreate, ProductUpdate, ProductOut, ProductListOut,
    VariantCreate, VariantUpdate, PaginatedProducts,
    CategoryCreate, CategoryUpdate, CategoryOut,
)
from app.services.activity_service import ActivityService

router = APIRouter(prefix="/products", tags=["products"])


# ==========================================
# Category Endpoints (Must be before /{product_id})
# ==========================================

@router.get("/categories", response_model=List[CategoryOut])
async def list_categories(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    stmt = (
        select(Category, func.count(Product.id).label("product_count"))
        .outerjoin(Product, Product.category_id == Category.id)
        .where(Category.workspace_id == workspace.id)
        .group_by(Category.id)
        .order_by(Category.name.asc())
    )
    res = await db.execute(stmt)
    rows = res.all()
    categories = []
    for cat, p_count in rows:
        categories.append(
            CategoryOut(
                id=cat.id,
                name=cat.name,
                slug=cat.slug,
                parent_id=cat.parent_id,
                product_count=p_count or 0,
            )
        )
    return categories


@router.post("/categories", response_model=CategoryOut, status_code=201)
async def create_category(
    body: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    slug = body.slug
    if not slug:
        slug = re.sub(r'[\s_]+', '-', body.name.strip().lower())
        if not slug:
            slug = f"cat-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"

    category = Category(
        workspace_id=workspace.id,
        name=body.name.strip(),
        slug=slug,
        parent_id=body.parent_id,
    )
    db.add(category)
    await db.commit()
    await db.refresh(category)
    return CategoryOut(
        id=category.id,
        name=category.name,
        slug=category.slug,
        parent_id=category.parent_id,
        product_count=0,
    )


@router.put("/categories/{category_id}", response_model=CategoryOut)
async def update_category(
    category_id: str,
    body: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    res = await db.execute(
        select(Category).where(Category.id == category_id, Category.workspace_id == workspace.id)
    )
    cat = res.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="دسته‌بندی یافت نشد")

    if body.name is not None:
        cat.name = body.name.strip()
    if body.slug is not None:
        cat.slug = body.slug.strip()
    if body.parent_id is not None:
        cat.parent_id = body.parent_id

    db.add(cat)
    await db.commit()
    await db.refresh(cat)

    cnt_res = await db.execute(select(func.count(Product.id)).where(Product.category_id == cat.id))
    p_count = cnt_res.scalar() or 0
    return CategoryOut(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        parent_id=cat.parent_id,
        product_count=p_count,
    )


@router.delete("/categories/{category_id}", status_code=204)
async def delete_category(
    category_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    res = await db.execute(
        select(Category).where(Category.id == category_id, Category.workspace_id == workspace.id)
    )
    cat = res.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="دسته‌بندی یافت نشد")

    await db.execute(update(Product).where(Product.category_id == cat.id).values(category_id=None))
    await db.delete(cat)
    await db.commit()


# ==========================================
# Product Catalog Endpoints
# ==========================================

@router.get("", response_model=PaginatedProducts)
async def list_products(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    category_id: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = select(Product).where(Product.workspace_id == workspace.id)
    if status:
        query = query.where(Product.status == status)
    if category_id:
        query = query.where(Product.category_id == category_id)
    if search:
        q = f"%{search}%"
        query = query.where(or_(Product.name.ilike(q), Product.sku.ilike(q), Product.brand.ilike(q)))

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    query = query.order_by(Product.created_at.desc()).offset((page - 1) * size).limit(size)
    products = (await db.execute(query)).scalars().all()

    items = []
    for p in products:
        total_stock = sum(
            (v.inventory.total_stock - v.inventory.reserved) if v.inventory else 0
            for v in p.variants
        )
        items.append(
            ProductListOut(
                id=p.id,
                sku=p.sku,
                name=p.name,
                price=p.price,
                discount_price=p.discount_price,
                status=p.status,
                brand=p.brand,
                material=p.material,
                season=p.season,
                images=p.images or [],
                variant_count=len(p.variants),
                total_stock=total_stock,
                category=p.category,
            )
        )

    return PaginatedProducts(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=math.ceil(total / size) if total else 1,
    )


@router.post("", response_model=ProductOut, status_code=201)
async def create_product(
    body: ProductCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    # Check SKU unique in workspace
    existing = await db.execute(
        select(Product).where(Product.workspace_id == workspace.id, Product.sku == body.sku)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="این SKU قبلاً ثبت شده است")

    product = Product(workspace_id=workspace.id, **body.model_dump())
    db.add(product)
    await db.flush()

    await ActivityService.log(
        db=db, workspace_id=workspace.id, user_id=current_user.id,
        action="product_created", entity_type="product", entity_id=product.id,
        description=f"محصول {product.name} اضافه شد",
    )
    await db.commit()
    await db.refresh(product)

    # Auto-post to Telegram Channel if enabled
    try:
        tg_cfg = workspace.telegram_config
        if tg_cfg.get("channel_auto_post") and tg_cfg.get("channel_id") and tg_cfg.get("bot_token"):
            from app.services.telegram_service import TelegramBotService
            await TelegramBotService.post_product_to_channel(
                workspace=workspace,
                product=product,
                channel_id=tg_cfg.get("channel_id"),
                db=db,
            )
    except Exception:
        pass

    return ProductOut.model_validate(product)


@router.get("/{product_id}", response_model=ProductOut)
async def get_product(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Product).where(Product.id == product_id, Product.workspace_id == workspace.id)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="محصول یافت نشد")
    return ProductOut.model_validate(product)


@router.put("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: str,
    body: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Product).where(Product.id == product_id, Product.workspace_id == workspace.id)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="محصول یافت نشد")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(product, k, v)
    db.add(product)
    await db.commit()
    await db.refresh(product)
    return ProductOut.model_validate(product)


@router.delete("/{product_id}", status_code=204)
async def delete_product(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Product).where(Product.id == product_id, Product.workspace_id == workspace.id)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="محصول یافت نشد")

    # Fetch variants and remove inventory
    v_res = await db.execute(select(ProductVariant.id).where(ProductVariant.product_id == product_id))
    variant_ids = v_res.scalars().all()
    if variant_ids:
        await db.execute(delete(InventoryItem).where(InventoryItem.variant_id.in_(variant_ids)))
        await db.execute(delete(InventoryTransaction).where(InventoryTransaction.variant_id.in_(variant_ids)))
        await db.execute(delete(ProductVariant).where(ProductVariant.id.in_(variant_ids)))

    await db.delete(product)
    await db.commit()


# ==========================================
# Variant Endpoints
# ==========================================

@router.get("/{product_id}/variants", response_model=List[dict])
async def list_variants(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(ProductVariant).where(
            ProductVariant.product_id == product_id,
            ProductVariant.workspace_id == workspace.id,
        )
    )
    variants = result.scalars().all()
    out = []
    for v in variants:
        out.append({
            "id": v.id,
            "product_id": v.product_id,
            "color": v.color,
            "size": v.size,
            "sku_suffix": v.sku_suffix,
            "price_override": v.price_override,
            "inventory": {
                "total_stock": v.inventory.total_stock if v.inventory else 0,
                "reserved": v.inventory.reserved if v.inventory else 0,
                "available": max(0, (v.inventory.total_stock - v.inventory.reserved)) if v.inventory else 0,
                "sold": v.inventory.sold if v.inventory else 0,
                "low_stock_threshold": v.inventory.low_stock_threshold if v.inventory else 5,
            } if v.inventory else None,
        })
    return out


@router.post("/{product_id}/variants", status_code=201)
async def add_variant(
    product_id: str,
    body: VariantCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Product).where(Product.id == product_id, Product.workspace_id == workspace.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="محصول یافت نشد")

    variant = ProductVariant(
        product_id=product_id,
        workspace_id=workspace.id,
        color=body.color,
        size=body.size,
        sku_suffix=body.sku_suffix,
        price_override=body.price_override,
    )
    db.add(variant)
    await db.flush()

    # Create inventory record
    inv = InventoryItem(
        variant_id=variant.id,
        workspace_id=workspace.id,
        total_stock=body.initial_stock,
        low_stock_threshold=body.low_stock_threshold,
    )
    db.add(inv)
    await db.commit()
    await db.refresh(variant)
    return variant


@router.put("/{product_id}/variants/{variant_id}")
async def update_variant(
    product_id: str,
    variant_id: str,
    body: VariantUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(ProductVariant).where(
            ProductVariant.id == variant_id,
            ProductVariant.product_id == product_id,
            ProductVariant.workspace_id == workspace.id,
        )
    )
    variant = result.scalar_one_or_none()
    if not variant:
        raise HTTPException(status_code=404, detail="واریانت یافت نشد")

    update_data = body.model_dump(exclude_unset=True)
    for field in ["color", "size", "sku_suffix", "price_override"]:
        if field in update_data:
            setattr(variant, field, update_data[field])

    # Check stock update
    if "total_stock" in update_data or "low_stock_threshold" in update_data:
        inv_res = await db.execute(select(InventoryItem).where(InventoryItem.variant_id == variant.id))
        inv = inv_res.scalar_one_or_none()
        if inv:
            if "total_stock" in update_data and update_data["total_stock"] is not None:
                inv.total_stock = update_data["total_stock"]
            if "low_stock_threshold" in update_data and update_data["low_stock_threshold"] is not None:
                inv.low_stock_threshold = update_data["low_stock_threshold"]
            db.add(inv)

    db.add(variant)
    await db.commit()
    await db.refresh(variant)
    return variant


@router.delete("/{product_id}/variants/{variant_id}", status_code=204)
async def delete_variant(
    product_id: str,
    variant_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(ProductVariant).where(
            ProductVariant.id == variant_id,
            ProductVariant.product_id == product_id,
            ProductVariant.workspace_id == workspace.id,
        )
    )
    variant = result.scalar_one_or_none()
    if not variant:
        raise HTTPException(status_code=404, detail="واریانت یافت نشد")

    await db.execute(delete(InventoryItem).where(InventoryItem.variant_id == variant_id))
    await db.execute(delete(InventoryTransaction).where(InventoryTransaction.variant_id == variant_id))
    await db.delete(variant)
    await db.commit()
