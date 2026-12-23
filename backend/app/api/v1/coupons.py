from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.coupon import Coupon
from app.models.workspace import Workspace
from app.models.user import User
from app.schemas.coupon import CouponCreate, CouponUpdate, CouponOut
from app.services.activity_service import ActivityService

router = APIRouter(prefix="/coupons", tags=["coupons"])


@router.get("", response_model=List[CouponOut])
async def list_coupons(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = (
        select(Coupon)
        .where(Coupon.workspace_id == workspace.id)
        .order_by(Coupon.created_at.desc())
    )
    result = await db.execute(query)
    coupons = result.scalars().all()
    return [CouponOut.model_validate(c) for c in coupons]


@router.post("", response_model=CouponOut, status_code=201)
async def create_coupon(
    body: CouponCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    clean_code = body.code.strip().upper()

    # Check unique code in workspace
    existing = await db.execute(
        select(Coupon).where(
            Coupon.workspace_id == workspace.id,
            Coupon.code == clean_code,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="این کد تخفیف قبلاً تعریف شده است")

    coupon = Coupon(
        workspace_id=workspace.id,
        code=clean_code,
        description=body.description,
        discount_type=body.discount_type,
        discount_value=body.discount_value,
        min_subtotal=body.min_subtotal,
        max_discount=body.max_discount,
        usage_limit=body.usage_limit,
        starts_at=body.starts_at,
        expires_at=body.expires_at,
        is_active=body.is_active,
    )
    db.add(coupon)
    await db.commit()
    await db.refresh(coupon)

    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=current_user.id,
        action="coupon_created",
        entity_type="coupon",
        entity_id=coupon.id,
        description=f"کد تخفیف {coupon.code} ایجاد شد",
    )

    return CouponOut.model_validate(coupon)


@router.put("/{coupon_id}", response_model=CouponOut)
async def update_coupon(
    coupon_id: str,
    body: CouponUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    res = await db.execute(
        select(Coupon).where(Coupon.id == coupon_id, Coupon.workspace_id == workspace.id)
    )
    coupon = res.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="کد تخفیف یافت نشد")

    for k, v in body.model_dump(exclude_unset=True).items():
        if k == "code" and v:
            setattr(coupon, k, v.strip().upper())
        else:
            setattr(coupon, k, v)

    db.add(coupon)
    await db.commit()
    await db.refresh(coupon)
    return CouponOut.model_validate(coupon)


@router.delete("/{coupon_id}", status_code=204)
async def delete_coupon(
    coupon_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    res = await db.execute(
        select(Coupon).where(Coupon.id == coupon_id, Coupon.workspace_id == workspace.id)
    )
    coupon = res.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="کد تخفیف یافت نشد")

    await db.delete(coupon)
    await db.commit()
