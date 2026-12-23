from typing import Literal, Dict, Any
from decimal import Decimal
from fastapi import APIRouter, Depends, Query, Body
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_workspace, get_current_user
from app.models.workspace import Workspace
from app.models.user import User
from app.services.dashboard_service import DashboardService
from app.schemas.analytics import (
    DashboardResponse, SalesChartResponse, FunnelResponse,
    AICopilotQueryRequest, AICopilotQueryResponse
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/dashboard", response_model=DashboardResponse)
async def dashboard(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    return await DashboardService.get_dashboard(db, workspace.id)


@router.get("/sales", response_model=SalesChartResponse)
async def sales_chart(
    period: str = Query("daily", enum=["daily", "weekly", "monthly"]),
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    return await DashboardService.get_sales_chart(db, workspace.id, period)


@router.get("/funnel", response_model=FunnelResponse)
async def funnel(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    return await DashboardService.get_funnel(db, workspace.id)


@router.post("/goal")
async def update_goal(
    body: Dict[str, Any] = Body(...),
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    target = Decimal(str(body.get("target_revenue", 150000000)))
    return await DashboardService.update_goal(db, workspace.id, target)


@router.post("/notes")
async def update_handover_notes(
    body: Dict[str, Any] = Body(...),
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    user: User = Depends(get_current_user),
):
    text = str(body.get("text", "")).strip()
    author = user.full_name or "ادمین فروشگاه"
    return await DashboardService.update_handover_note(db, workspace.id, text, author)


@router.post("/ask-ai", response_model=AICopilotQueryResponse)
async def ask_copilot(
    body: AICopilotQueryRequest,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    return await DashboardService.ask_copilot(db, workspace.id, body.query)
