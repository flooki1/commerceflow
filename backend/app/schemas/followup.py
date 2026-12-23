from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class FollowUpCreate(BaseModel):
    customer_id: str
    reason: str
    scheduled_at: datetime
    order_id: Optional[str] = None
    conversation_id: Optional[str] = None
    priority: str = "normal"
    assigned_to: Optional[str] = None
    notes: Optional[str] = None


class FollowUpUpdate(BaseModel):
    reason: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    priority: Optional[str] = None
    assigned_to: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None


class SnoozeRequest(BaseModel):
    snoozed_until: datetime


class CustomerMiniOut(BaseModel):
    id: str
    full_name: str
    instagram_username: Optional[str]
    model_config = {"from_attributes": True}


class FollowUpOut(BaseModel):
    id: str
    workspace_id: str
    customer_id: str
    order_id: Optional[str]
    conversation_id: Optional[str]
    reason: str
    priority: str
    scheduled_at: datetime
    assigned_to: Optional[str]
    status: str
    notes: Optional[str]
    completed_at: Optional[datetime]
    snoozed_until: Optional[datetime]
    created_at: datetime
    customer: Optional[CustomerMiniOut] = None

    model_config = {"from_attributes": True}


class PaginatedFollowUps(BaseModel):
    items: List[FollowUpOut]
    total: int
    page: int
    size: int
    pages: int
