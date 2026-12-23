from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.automation import AutomationRule, AutomationExecution
from app.models.workspace import Workspace
from app.models.user import User

router = APIRouter(prefix="/automations", tags=["automations"])


class RuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    trigger_type: str
    conditions: Optional[List[Dict[str, Any]]] = []
    actions: List[Dict[str, Any]]
    is_active: bool = True


class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    trigger_type: Optional[str] = None
    conditions: Optional[List[Dict[str, Any]]] = None
    actions: Optional[List[Dict[str, Any]]] = None
    is_active: Optional[bool] = None


class RuleOut(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    trigger_type: str
    conditions: Optional[List[Dict[str, Any]]] = []
    actions: List[Dict[str, Any]]
    is_active: bool
    execution_count: int

    model_config = {"from_attributes": True}


@router.get("/meta")
async def get_automation_metadata():
    """Return available deterministic triggers, operators, and actions."""
    return {
        "triggers": [
            {"key": "comment_received", "label": "دریافت کامنت در پست یا ریلز اینستاگرام", "category": "instagram"},
            {"key": "message_received", "label": "دریافت پیام در دایرکت اینستاگرام", "category": "instagram"},
            {"key": "direct_quick_reply", "label": "کلیک مشتری روی دکمه‌های شیشه‌ای دایرکت", "category": "instagram"},
            {"key": "order_created", "label": "ثبت سفارش جدید در فروشگاه", "category": "order"},
            {"key": "order_status_changed", "label": "تغییر وضعیت سفارش (مثلاً پرداخت شده)", "category": "order"},
            {"key": "stock_low", "label": "هشدار کسری موجودی کالا در انبار", "category": "inventory"},
            {"key": "days_since_last_purchase", "label": "گذشت زمان از آخرین خرید (یادآوری مشتری)", "category": "marketing"},
        ],
        "operators": [
            {"key": "contains", "label": "شامل کلمه/عبارت باشد"},
            {"key": "equals", "label": "دقیقاً برابر باشد با"},
            {"key": "any", "label": "هر پیامی/کامنتی (بدون شرط کلمه)"},
            {"key": "starts_with", "label": "شروع شود با"},
        ],
        "actions": [
            {"key": "send_dm", "label": "ارسال خودکار پیام و لینک در دایرکت"},
            {"key": "send_template", "label": "ارسال قالب آماده دایرکت"},
            {"key": "change_customer_status", "label": "ارتقای برچسب و وضعیت مشتری"},
            {"key": "create_followup", "label": "ایجاد وظیفه پیگیری خودکار"},
            {"key": "send_notification", "label": "ارسال هشدار به ادمین"},
        ],
    }


@router.get("", response_model=List[RuleOut])
async def list_rules(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(AutomationRule)
        .where(AutomationRule.workspace_id == workspace.id)
        .order_by(AutomationRule.created_at.desc())
    )
    rules = result.scalars().all()
    # Normalize execution_count to int safely
    items = []
    for r in rules:
        count = int(r.execution_count) if str(r.execution_count).isdigit() else 0
        items.append(
            RuleOut(
                id=r.id,
                name=r.name,
                description=r.description,
                trigger_type=r.trigger_type,
                conditions=r.conditions or [],
                actions=r.actions or [],
                is_active=r.is_active,
                execution_count=count,
            )
        )
    return items


@router.post("", response_model=RuleOut, status_code=201)
async def create_rule(
    body: RuleCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    rule = AutomationRule(
        workspace_id=workspace.id,
        name=body.name,
        description=body.description,
        trigger_type=body.trigger_type,
        conditions=body.conditions,
        actions=body.actions,
        is_active=body.is_active,
        execution_count=0,
        created_by=current_user.id,
    )
    db.add(rule)
    await db.commit()
    await db.refresh(rule)
    return RuleOut(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        trigger_type=rule.trigger_type,
        conditions=rule.conditions or [],
        actions=rule.actions or [],
        is_active=rule.is_active,
        execution_count=0,
    )


@router.get("/{rule_id}", response_model=RuleOut)
async def get_rule(
    rule_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(AutomationRule).where(
            AutomationRule.id == rule_id,
            AutomationRule.workspace_id == workspace.id,
        )
    )
    rule = result.scalar_one_or_none()
    if not rule:
        raise HTTPException(status_code=404, detail="قانون مورد نظر یافت نشد")
    
    count = int(rule.execution_count) if str(rule.execution_count).isdigit() else 0
    return RuleOut(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        trigger_type=rule.trigger_type,
        conditions=rule.conditions or [],
        actions=rule.actions or [],
        is_active=rule.is_active,
        execution_count=count,
    )


@router.put("/{rule_id}", response_model=RuleOut)
async def update_rule(
    rule_id: str,
    body: RuleUpdate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(AutomationRule).where(
            AutomationRule.id == rule_id,
            AutomationRule.workspace_id == workspace.id,
        )
    )
    rule = result.scalar_one_or_none()
    if not rule:
        raise HTTPException(status_code=404, detail="قانون مورد نظر یافت نشد")

    if body.name is not None:
        rule.name = body.name
    if body.description is not None:
        rule.description = body.description
    if body.trigger_type is not None:
        rule.trigger_type = body.trigger_type
    if body.conditions is not None:
        rule.conditions = body.conditions
    if body.actions is not None:
        rule.actions = body.actions
    if body.is_active is not None:
        rule.is_active = body.is_active

    db.add(rule)
    await db.commit()
    await db.refresh(rule)

    count = int(rule.execution_count) if str(rule.execution_count).isdigit() else 0
    return RuleOut(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        trigger_type=rule.trigger_type,
        conditions=rule.conditions or [],
        actions=rule.actions or [],
        is_active=rule.is_active,
        execution_count=count,
    )


@router.post("/{rule_id}/toggle")
async def toggle_rule(
    rule_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(AutomationRule).where(
            AutomationRule.id == rule_id,
            AutomationRule.workspace_id == workspace.id,
        )
    )
    rule = result.scalar_one_or_none()
    if not rule:
        raise HTTPException(status_code=404, detail="قانون یافت نشد")

    rule.is_active = not rule.is_active
    db.add(rule)
    await db.commit()
    return {"id": rule.id, "is_active": rule.is_active}


@router.delete("/{rule_id}", status_code=204)
async def delete_rule(
    rule_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(AutomationRule).where(
            AutomationRule.id == rule_id,
            AutomationRule.workspace_id == workspace.id,
        )
    )
    rule = result.scalar_one_or_none()
    if rule:
        await db.delete(rule)
        await db.commit()
