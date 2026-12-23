import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.customer import Customer, Tag, CustomerTag
from app.models.user import User
from app.models.workspace import Workspace
from app.schemas.customer import (
    CustomerCreate, CustomerUpdate, CustomerOut, CustomerListOut, PaginatedCustomers
)
from app.services.activity_service import ActivityService

router = APIRouter(prefix="/customers", tags=["customers"])


@router.get("", response_model=PaginatedCustomers)
async def list_customers(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    search: Optional[str] = None,
    assigned_to: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = select(Customer).where(Customer.workspace_id == workspace.id)

    if status:
        query = query.where(Customer.status == status)
    if assigned_to:
        query = query.where(Customer.assigned_to == assigned_to)
    if search:
        q = f"%{search}%"
        query = query.where(
            or_(
                Customer.full_name.ilike(q),
                Customer.instagram_username.ilike(q),
                Customer.phone.ilike(q),
                Customer.email.ilike(q),
            )
        )

    # Count total
    count_q = select(func.count()).select_from(query.subquery())
    total_r = await db.execute(count_q)
    total = total_r.scalar() or 0

    # Paginate
    query = query.order_by(Customer.created_at.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    customers = result.scalars().all()

    return PaginatedCustomers(
        items=[CustomerListOut.model_validate(c) for c in customers],
        total=total,
        page=page,
        size=size,
        pages=math.ceil(total / size) if total > 0 else 1,
    )


@router.post("", response_model=CustomerOut, status_code=201)
async def create_customer(
    body: CustomerCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    from datetime import datetime, timezone
    customer = Customer(
        workspace_id=workspace.id,
        first_contact=datetime.now(timezone.utc),
        last_contact=datetime.now(timezone.utc),
        **body.model_dump(exclude_none=True),
    )
    db.add(customer)
    await db.flush()

    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=current_user.id,
        action="customer_created",
        entity_type="customer",
        entity_id=customer.id,
        description=f"مشتری {customer.full_name} اضافه شد",
    )
    await db.commit()
    await db.refresh(customer)
    return CustomerOut.model_validate(customer)


@router.get("/{customer_id}", response_model=CustomerOut)
async def get_customer(
    customer_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.workspace_id == workspace.id)
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=404, detail="مشتری یافت نشد")
    return CustomerOut.model_validate(customer)


@router.put("/{customer_id}", response_model=CustomerOut)
async def update_customer(
    customer_id: str,
    body: CustomerUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.workspace_id == workspace.id)
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=404, detail="مشتری یافت نشد")

    old_status = customer.status
    update_data = body.model_dump(exclude_none=True)
    for k, v in update_data.items():
        setattr(customer, k, v)
    db.add(customer)

    if "status" in update_data and update_data["status"] != old_status:
        await ActivityService.log(
            db=db,
            workspace_id=workspace.id,
            user_id=current_user.id,
            action="customer_status_changed",
            entity_type="customer",
            entity_id=customer.id,
            old_value={"status": old_status},
            new_value={"status": update_data["status"]},
            description=f"وضعیت مشتری {customer.full_name} از {old_status} به {update_data['status']} تغییر کرد",
        )

    await db.commit()
    await db.refresh(customer)
    return CustomerOut.model_validate(customer)


@router.delete("/{customer_id}", status_code=204)
async def delete_customer(
    customer_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.workspace_id == workspace.id)
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=404, detail="مشتری یافت نشد")
    await db.delete(customer)
    await db.commit()


@router.get("/{customer_id}/timeline")
async def customer_timeline(
    customer_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """Return chronological timeline of customer events."""
    from app.models.order import Order
    from app.models.conversation import Conversation
    from app.models.automation import FollowUp
    from app.models.activity import ActivityLog

    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.workspace_id == workspace.id)
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=404, detail="مشتری یافت نشد")

    events = []

    # Orders
    orders_r = await db.execute(
        select(Order).where(Order.customer_id == customer_id).order_by(Order.created_at.desc())
    )
    for o in orders_r.scalars():
        events.append({
            "type": "order",
            "date": o.created_at.isoformat(),
            "data": {"order_number": o.order_number, "status": o.status, "total": str(o.total), "id": o.id},
        })

    # Conversations
    conv_r = await db.execute(
        select(Conversation).where(Conversation.customer_id == customer_id).order_by(Conversation.created_at.desc())
    )
    for c in conv_r.scalars():
        events.append({
            "type": "conversation",
            "date": c.created_at.isoformat(),
            "data": {"status": c.status, "priority": c.priority, "id": c.id},
        })

    # Follow-ups
    fu_r = await db.execute(
        select(FollowUp).where(FollowUp.customer_id == customer_id).order_by(FollowUp.scheduled_at.desc())
    )
    for f in fu_r.scalars():
        events.append({
            "type": "followup",
            "date": f.created_at.isoformat(),
            "data": {"reason": f.reason, "status": f.status, "priority": f.priority, "id": f.id},
        })

    # Activity logs for this customer
    act_r = await db.execute(
        select(ActivityLog).where(
            ActivityLog.workspace_id == workspace.id,
            ActivityLog.entity_type == "customer",
            ActivityLog.entity_id == customer_id,
        ).order_by(ActivityLog.created_at.desc())
    )
    for a in act_r.scalars():
        events.append({
            "type": "activity",
            "date": a.created_at.isoformat(),
            "data": {"action": a.action, "description": a.description,
                     "old_value": a.old_value, "new_value": a.new_value},
        })

    # Sort all events by date desc
    events.sort(key=lambda x: x["date"], reverse=True)
    return {"customer_id": customer_id, "events": events}


@router.post("/{customer_id}/tags")
async def add_tag(
    customer_id: str,
    tag_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.workspace_id == workspace.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="مشتری یافت نشد")

    ct = CustomerTag(customer_id=customer_id, tag_id=tag_id)
    db.add(ct)
    await db.commit()
    return {"status": "ok"}


@router.delete("/{customer_id}/tags/{tag_id}", status_code=204)
async def remove_tag(
    customer_id: str,
    tag_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(CustomerTag).where(CustomerTag.customer_id == customer_id, CustomerTag.tag_id == tag_id)
    )
    ct = result.scalar_one_or_none()
    if ct:
        await db.delete(ct)
        await db.commit()
