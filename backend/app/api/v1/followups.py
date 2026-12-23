import math
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.workspace import Workspace
from app.models.user import User
from app.models.automation import FollowUp
from app.models.customer import Customer
from app.schemas.followup import FollowUpCreate, FollowUpUpdate, FollowUpOut, SnoozeRequest, PaginatedFollowUps
from fastapi import HTTPException

router = APIRouter(prefix="/followups", tags=["followups"])


@router.get("", response_model=PaginatedFollowUps)
async def list_followups(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_to: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = select(FollowUp).where(FollowUp.workspace_id == workspace.id)
    if status:
        query = query.where(FollowUp.status == status)
    if priority:
        query = query.where(FollowUp.priority == priority)
    if assigned_to:
        query = query.where(FollowUp.assigned_to == assigned_to)

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar() or 0
    query = query.order_by(FollowUp.scheduled_at.asc()).offset((page - 1) * size).limit(size)
    followups = (await db.execute(query)).scalars().all()

    items = []
    for f in followups:
        cust_r = await db.execute(select(Customer).where(Customer.id == f.customer_id))
        cust = cust_r.scalar_one_or_none()
        fo = FollowUpOut.model_validate(f)
        fo.customer = cust
        items.append(fo)

    return PaginatedFollowUps(items=items, total=total, page=page, size=size, pages=math.ceil(total / size) if total else 1)


@router.post("", response_model=FollowUpOut, status_code=201)
async def create_followup(
    body: FollowUpCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    followup = FollowUp(
        workspace_id=workspace.id,
        created_by=current_user.id,
        **body.model_dump(),
    )
    db.add(followup)
    await db.commit()
    await db.refresh(followup)
    return FollowUpOut.model_validate(followup)


@router.put("/{followup_id}", response_model=FollowUpOut)
async def update_followup(
    followup_id: str,
    body: FollowUpUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(FollowUp).where(FollowUp.id == followup_id, FollowUp.workspace_id == workspace.id)
    )
    f = result.scalar_one_or_none()
    if not f:
        raise HTTPException(status_code=404, detail="پیگیری یافت نشد")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(f, k, v)
    db.add(f)
    await db.commit()
    await db.refresh(f)
    return FollowUpOut.model_validate(f)


@router.post("/{followup_id}/complete", response_model=FollowUpOut)
async def complete_followup(
    followup_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(FollowUp).where(FollowUp.id == followup_id, FollowUp.workspace_id == workspace.id)
    )
    f = result.scalar_one_or_none()
    if not f:
        raise HTTPException(status_code=404, detail="پیگیری یافت نشد")
    f.status = "completed"
    f.completed_at = datetime.now(timezone.utc)
    db.add(f)
    await db.commit()
    await db.refresh(f)
    return FollowUpOut.model_validate(f)


@router.post("/{followup_id}/snooze", response_model=FollowUpOut)
async def snooze_followup(
    followup_id: str,
    body: SnoozeRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(FollowUp).where(FollowUp.id == followup_id, FollowUp.workspace_id == workspace.id)
    )
    f = result.scalar_one_or_none()
    if not f:
        raise HTTPException(status_code=404, detail="پیگیری یافت نشد")
    f.status = "snoozed"
    f.snoozed_until = body.snoozed_until
    f.scheduled_at = body.snoozed_until
    db.add(f)
    await db.commit()
    await db.refresh(f)
    return FollowUpOut.model_validate(f)
