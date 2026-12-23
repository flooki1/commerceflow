from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.workspace import Workspace
from app.models.user import User

router = APIRouter(prefix="/campaigns", tags=["campaigns"])

# In-memory mock or simple table for marketing campaigns
_CAMPAIGNS_STORE: List[Dict[str, Any]] = [
    {
        "id": "camp-1",
        "name": "تخفیف پایان فصل بهار",
        "type": "direct_message",
        "target_segment": "VIP و مشتریان وفادار",
        "status": "active",
        "sent_count": 48,
        "conversion_count": 14,
        "conversion_rate": "29.1%",
        "created_at": "2026-09-15T10:00:00Z",
    },
    {
        "id": "camp-2",
        "name": "اعلام شارژ مجدد هودی و دورس پاییزه",
        "type": "direct_message",
        "target_segment": "علاقه‌مندان به کالای ناموجود",
        "status": "scheduled",
        "sent_count": 0,
        "conversion_count": 0,
        "conversion_rate": "0%",
        "created_at": "2026-09-20T14:30:00Z",
    },
    {
        "id": "camp-3",
        "name": "فعال‌سازی مجدد مشتریان خاموش (بیش از ۶۰ روز)",
        "type": "direct_message",
        "target_segment": "مشتریان غیرفعال",
        "status": "completed",
        "sent_count": 35,
        "conversion_count": 8,
        "conversion_rate": "22.8%",
        "created_at": "2026-09-01T09:00:00Z",
    },
]


class CampaignCreate(BaseModel):
    name: str
    target_segment: str
    message_content: str


@router.get("")
async def list_campaigns(
    workspace: Workspace = Depends(get_current_workspace),
):
    return _CAMPAIGNS_STORE


@router.post("", status_code=201)
async def create_campaign(
    body: CampaignCreate,
    workspace: Workspace = Depends(get_current_workspace),
):
    new_c = {
        "id": f"camp-{len(_CAMPAIGNS_STORE) + 1}",
        "name": body.name,
        "type": "direct_message",
        "target_segment": body.target_segment,
        "status": "active",
        "sent_count": 1,
        "conversion_count": 0,
        "conversion_rate": "0%",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    _CAMPAIGNS_STORE.insert(0, new_c)
    return new_c
