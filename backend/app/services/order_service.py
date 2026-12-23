from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status

from app.models.order import Order, OrderItem, Payment
from app.models.customer import Customer
from app.models.inventory import InventoryItem
from app.services.inventory_service import InventoryService
from app.services.activity_service import ActivityService


VALID_STATUS_TRANSITIONS = {
    "new": ["confirmed", "cancelled"],
    "confirmed": ["awaiting_payment", "cancelled"],
    "awaiting_payment": ["paid", "cancelled"],
    "paid": ["processing", "cancelled"],
    "processing": ["shipped", "cancelled"],
    "shipped": ["delivered"],
    "delivered": ["returned"],
    "cancelled": [],
    "returned": [],
}


class OrderService:

    @staticmethod
    async def generate_order_number(db: AsyncSession) -> str:
        today = datetime.now(timezone.utc).strftime("%Y%m%d")
        result = await db.execute(
            select(func.count(Order.id)).where(Order.order_number.like(f"CF-{today}%"))
        )
        count = result.scalar() or 0
        return f"CF-{today}-{count + 1:04d}"

    @staticmethod
    async def validate_status_transition(current: str, new: str):
        allowed = VALID_STATUS_TRANSITIONS.get(current, [])
        if new not in allowed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot transition from '{current}' to '{new}'. Allowed: {allowed}",
            )

    @staticmethod
    async def change_status(
        db: AsyncSession,
        order: Order,
        new_status: str,
        workspace_id: str,
        user_id: Optional[str] = None,
        tracking_code: Optional[str] = None,
        shipping_carrier: Optional[str] = None,
        notes: Optional[str] = None,
    ) -> Order:
        await OrderService.validate_status_transition(order.status, new_status)

        old_status = order.status
        now = datetime.now(timezone.utc)
        order.status = new_status
        db.add(order)

        # === Status-specific side effects ===
        if new_status == "paid":
            order.payment_status = "paid"
            order.paid_at = now

            # Move reserved → sold for each item
            for item in order.items:
                if item.variant_id:
                    await InventoryService.sell(
                        db=db,
                        variant_id=item.variant_id,
                        workspace_id=workspace_id,
                        quantity=item.quantity,
                        reference_id=order.id,
                        created_by=user_id,
                    )

            # Update customer stats
            await OrderService._update_customer_stats(db, order.customer_id, workspace_id)

        elif new_status == "shipped":
            order.shipped_at = now
            if tracking_code:
                order.tracking_code = tracking_code
            if shipping_carrier:
                order.shipping_carrier = shipping_carrier

        elif new_status == "delivered":
            order.delivered_at = now

        elif new_status == "cancelled":
            # If not yet paid, release reserved stock
            if old_status not in ("paid", "processing", "shipped", "delivered"):
                for item in order.items:
                    if item.variant_id:
                        try:
                            await InventoryService.release_reservation(
                                db=db,
                                variant_id=item.variant_id,
                                workspace_id=workspace_id,
                                quantity=item.quantity,
                                reference_id=order.id,
                                note="Order cancelled",
                                created_by=user_id,
                            )
                        except Exception:
                            pass  # Best effort release

        elif new_status == "returned":
            # Return sold items to available stock
            for item in order.items:
                if item.variant_id:
                    try:
                        await InventoryService.return_to_stock(
                            db=db,
                            variant_id=item.variant_id,
                            workspace_id=workspace_id,
                            quantity=item.quantity,
                            reference_id=order.id,
                            note="Order returned",
                            created_by=user_id,
                        )
                    except Exception:
                        pass

            # Adjust customer stats
            await OrderService._adjust_customer_stats_for_return(db, order)

        order.status = new_status
        if notes:
            existing_notes = order.notes or ""
            order.notes = f"{existing_notes}\n[{now.isoformat()}] {notes}".strip()

        db.add(order)

        # Log activity
        await ActivityService.log(
            db=db,
            workspace_id=workspace_id,
            user_id=user_id,
            action="order_status_changed",
            entity_type="order",
            entity_id=order.id,
            old_value={"status": old_status},
            new_value={"status": new_status},
            description=f"سفارش {order.order_number} از {old_status} به {new_status} تغییر کرد",
        )

        return order

    @staticmethod
    async def _update_customer_stats(
        db: AsyncSession, customer_id: str, workspace_id: str
    ):
        """Recalculate and update denormalized customer stats."""
        result = await db.execute(
            select(Customer).where(Customer.id == customer_id)
        )
        customer = result.scalar_one_or_none()
        if not customer:
            return

        # Count paid orders
        paid_orders_result = await db.execute(
            select(func.count(Order.id), func.sum(Order.total)).where(
                Order.customer_id == customer_id,
                Order.status.in_(["paid", "processing", "shipped", "delivered"]),
                Order.workspace_id == workspace_id,
            )
        )
        row = paid_orders_result.one()
        total_orders = row[0] or 0
        total_spent = row[1] or Decimal("0")
        avg = total_spent / total_orders if total_orders > 0 else Decimal("0")

        customer.total_orders = total_orders
        customer.total_spent = total_spent
        customer.avg_order_value = avg
        customer.last_order_at = datetime.now(timezone.utc)

        # Auto-upgrade status
        if total_orders == 1 and customer.status not in ("VIP",):
            customer.status = "Purchased"
        elif total_orders > 1 and customer.status == "Purchased":
            customer.status = "RepeatCustomer"
        if (total_orders > 5 or total_spent > Decimal("5000000")) and customer.status in (
            "Purchased", "RepeatCustomer"
        ):
            customer.status = "VIP"

        db.add(customer)

    @staticmethod
    async def _adjust_customer_stats_for_return(db: AsyncSession, order: Order):
        result = await db.execute(select(Customer).where(Customer.id == order.customer_id))
        customer = result.scalar_one_or_none()
        if not customer:
            return
        customer.total_orders = max(0, customer.total_orders - 1)
        customer.total_spent = max(Decimal("0"), customer.total_spent - order.total)
        if customer.total_orders > 0:
            customer.avg_order_value = customer.total_spent / customer.total_orders
        else:
            customer.avg_order_value = Decimal("0")
        db.add(customer)
