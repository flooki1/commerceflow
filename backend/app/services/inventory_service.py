from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.inventory import InventoryItem, InventoryTransaction
from fastapi import HTTPException, status


class InventoryService:
    """
    Handles all inventory mutations atomically.
    All methods must be called within an active DB session/transaction.
    """

    @staticmethod
    async def get_item(db: AsyncSession, variant_id: str, workspace_id: str) -> InventoryItem:
        result = await db.execute(
            select(InventoryItem).where(
                InventoryItem.variant_id == variant_id,
                InventoryItem.workspace_id == workspace_id,
            )
        )
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Inventory not found for variant {variant_id}",
            )
        return item

    @staticmethod
    async def reserve(
        db: AsyncSession,
        variant_id: str,
        workspace_id: str,
        quantity: int,
        reference_type: str,
        reference_id: str,
        created_by: Optional[str] = None,
    ) -> InventoryItem:
        """Reserve stock when an order is created. Uses DB-level locking."""
        result = await db.execute(
            select(InventoryItem)
            .where(
                InventoryItem.variant_id == variant_id,
                InventoryItem.workspace_id == workspace_id,
            )
            .with_for_update()
        )
        item = result.scalar_one_or_none()

        if not item:
            raise HTTPException(status_code=404, detail=f"Inventory not found for variant {variant_id}")

        available = item.total_stock - item.reserved
        if available < quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Insufficient stock. Available: {available}, Requested: {quantity}",
            )

        item.reserved += quantity
        db.add(item)

        tx = InventoryTransaction(
            workspace_id=workspace_id,
            variant_id=variant_id,
            type="reserve",
            quantity=quantity,
            reference_type=reference_type,
            reference_id=reference_id,
            created_by=created_by,
        )
        db.add(tx)
        return item

    @staticmethod
    async def release_reservation(
        db: AsyncSession,
        variant_id: str,
        workspace_id: str,
        quantity: int,
        reference_id: str,
        note: Optional[str] = None,
        created_by: Optional[str] = None,
    ) -> InventoryItem:
        """Release reservation when order is cancelled (before payment)."""
        result = await db.execute(
            select(InventoryItem)
            .where(
                InventoryItem.variant_id == variant_id,
                InventoryItem.workspace_id == workspace_id,
            )
            .with_for_update()
        )
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(status_code=404, detail="Inventory not found")

        item.reserved = max(0, item.reserved - quantity)
        db.add(item)

        tx = InventoryTransaction(
            workspace_id=workspace_id,
            variant_id=variant_id,
            type="release",
            quantity=quantity,
            reference_type="order",
            reference_id=reference_id,
            note=note,
            created_by=created_by,
        )
        db.add(tx)
        return item

    @staticmethod
    async def sell(
        db: AsyncSession,
        variant_id: str,
        workspace_id: str,
        quantity: int,
        reference_id: str,
        created_by: Optional[str] = None,
    ) -> InventoryItem:
        """Convert reserved stock to sold when payment confirmed."""
        result = await db.execute(
            select(InventoryItem)
            .where(
                InventoryItem.variant_id == variant_id,
                InventoryItem.workspace_id == workspace_id,
            )
            .with_for_update()
        )
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(status_code=404, detail="Inventory not found")

        item.reserved = max(0, item.reserved - quantity)
        item.total_stock = max(0, item.total_stock - quantity)
        item.sold += quantity
        db.add(item)

        tx = InventoryTransaction(
            workspace_id=workspace_id,
            variant_id=variant_id,
            type="sell",
            quantity=quantity,
            reference_type="order",
            reference_id=reference_id,
            created_by=created_by,
        )
        db.add(tx)
        return item

    @staticmethod
    async def restock(
        db: AsyncSession,
        variant_id: str,
        workspace_id: str,
        quantity: int,
        note: Optional[str] = None,
        created_by: Optional[str] = None,
    ) -> InventoryItem:
        """Add stock (restock event)."""
        result = await db.execute(
            select(InventoryItem)
            .where(
                InventoryItem.variant_id == variant_id,
                InventoryItem.workspace_id == workspace_id,
            )
            .with_for_update()
        )
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(status_code=404, detail="Inventory not found")

        item.total_stock += quantity
        db.add(item)

        tx = InventoryTransaction(
            workspace_id=workspace_id,
            variant_id=variant_id,
            type="restock",
            quantity=quantity,
            reference_type="manual",
            note=note,
            created_by=created_by,
        )
        db.add(tx)
        return item

    @staticmethod
    async def return_to_stock(
        db: AsyncSession,
        variant_id: str,
        workspace_id: str,
        quantity: int,
        reference_id: str,
        note: Optional[str] = None,
        created_by: Optional[str] = None,
    ) -> InventoryItem:
        """Return sold items back to available stock (order returned)."""
        result = await db.execute(
            select(InventoryItem)
            .where(
                InventoryItem.variant_id == variant_id,
                InventoryItem.workspace_id == workspace_id,
            )
            .with_for_update()
        )
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(status_code=404, detail="Inventory not found")

        item.sold = max(0, item.sold - quantity)
        # total_stock increases — items are now available
        item.total_stock += quantity
        db.add(item)

        tx = InventoryTransaction(
            workspace_id=workspace_id,
            variant_id=variant_id,
            type="return",
            quantity=quantity,
            reference_type="order",
            reference_id=reference_id,
            note=note,
            created_by=created_by,
        )
        db.add(tx)
        return item

    @staticmethod
    async def adjust(
        db: AsyncSession,
        variant_id: str,
        workspace_id: str,
        quantity: int,  # positive = add, negative = remove
        note: Optional[str] = None,
        created_by: Optional[str] = None,
    ) -> InventoryItem:
        """Manual stock adjustment."""
        result = await db.execute(
            select(InventoryItem)
            .where(
                InventoryItem.variant_id == variant_id,
                InventoryItem.workspace_id == workspace_id,
            )
            .with_for_update()
        )
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(status_code=404, detail="Inventory not found")

        item.total_stock = max(0, item.total_stock + quantity)
        db.add(item)

        tx = InventoryTransaction(
            workspace_id=workspace_id,
            variant_id=variant_id,
            type="adjustment",
            quantity=quantity,
            reference_type="manual",
            note=note,
            created_by=created_by,
        )
        db.add(tx)
        return item
