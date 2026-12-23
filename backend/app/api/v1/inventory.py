import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.inventory import InventoryItem, InventoryTransaction
from app.models.product import ProductVariant, Product
from app.models.workspace import Workspace
from app.models.user import User
from app.schemas.inventory import (
    RestockRequest, AdjustStockRequest, InventoryTransactionOut,
    PaginatedInventoryTransactions
)
from app.services.inventory_service import InventoryService

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("")
async def list_inventory(
    low_stock_only: bool = False,
    product_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = (
        select(InventoryItem, ProductVariant, Product)
        .join(ProductVariant, InventoryItem.variant_id == ProductVariant.id)
        .join(Product, ProductVariant.product_id == Product.id)
        .where(InventoryItem.workspace_id == workspace.id)
    )

    if product_id:
        query = query.where(ProductVariant.product_id == product_id)

    if low_stock_only:
        query = query.where(
            (InventoryItem.total_stock - InventoryItem.reserved) <= InventoryItem.low_stock_threshold
        )

    result = await db.execute(query.order_by(Product.name, ProductVariant.color, ProductVariant.size))
    rows = result.all()

    stats = {
        "total_skus": len(rows),
        "out_of_stock": sum(1 for inv, _, _ in rows if (inv.total_stock - inv.reserved) <= 0),
        "low_stock": sum(
            1 for inv, _, _ in rows
            if 0 < (inv.total_stock - inv.reserved) <= inv.low_stock_threshold
        ),
        "total_available": sum(max(0, inv.total_stock - inv.reserved) for inv, _, _ in rows),
    }

    items = [
        {
            "id": inv.id,
            "variant_id": inv.variant_id,
            "total_stock": inv.total_stock,
            "reserved": inv.reserved,
            "available": max(0, inv.total_stock - inv.reserved),
            "sold": inv.sold,
            "low_stock_threshold": inv.low_stock_threshold,
            "color": var.color,
            "size": var.size,
            "sku_suffix": var.sku_suffix,
            "product_id": prod.id,
            "product_name": prod.name,
            "product_sku": prod.sku,
            "updated_at": inv.updated_at.isoformat(),
        }
        for inv, var, prod in rows
    ]

    return {"stats": stats, "items": items}


@router.get("/{variant_id}")
async def get_inventory(
    variant_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(InventoryItem).where(
            InventoryItem.variant_id == variant_id,
            InventoryItem.workspace_id == workspace.id,
        )
    )
    inv = result.scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="موجودی یافت نشد")

    return {
        "id": inv.id,
        "variant_id": inv.variant_id,
        "total_stock": inv.total_stock,
        "reserved": inv.reserved,
        "available": max(0, inv.total_stock - inv.reserved),
        "sold": inv.sold,
        "low_stock_threshold": inv.low_stock_threshold,
        "updated_at": inv.updated_at.isoformat(),
    }


@router.post("/restock")
async def restock(
    body: RestockRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    item = await InventoryService.restock(
        db=db,
        variant_id=body.variant_id,
        workspace_id=workspace.id,
        quantity=body.quantity,
        note=body.note,
        created_by=current_user.id,
    )
    await db.commit()
    return {"message": "موجودی با موفقیت افزایش یافت", "available": max(0, item.total_stock - item.reserved)}


@router.post("/adjust")
async def adjust_stock(
    body: AdjustStockRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    item = await InventoryService.adjust(
        db=db,
        variant_id=body.variant_id,
        workspace_id=workspace.id,
        quantity=body.quantity,
        note=body.note,
        created_by=current_user.id,
    )
    await db.commit()
    return {"message": "موجودی تنظیم شد", "available": max(0, item.total_stock - item.reserved)}


@router.get("/transactions")
async def inventory_transactions(
    variant_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = select(InventoryTransaction).where(InventoryTransaction.workspace_id == workspace.id)
    if variant_id:
        query = query.where(InventoryTransaction.variant_id == variant_id)

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    query = query.order_by(InventoryTransaction.created_at.desc()).offset((page - 1) * size).limit(size)
    txs = (await db.execute(query)).scalars().all()

    return PaginatedInventoryTransactions(
        items=[InventoryTransactionOut.model_validate(t) for t in txs],
        total=total,
        page=page,
        size=size,
        pages=math.ceil(total / size) if total else 1,
    )
