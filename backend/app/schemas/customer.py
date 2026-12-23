from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal


class TagOut(BaseModel):
    id: str
    name: str
    color: str
    model_config = {"from_attributes": True}


class CustomerCreate(BaseModel):
    full_name: str
    instagram_username: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postal_code: Optional[str] = None
    status: str = "New"
    assigned_to: Optional[str] = None
    notes: Optional[str] = None


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = None
    instagram_username: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postal_code: Optional[str] = None
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    notes: Optional[str] = None


class AssignedStaffOut(BaseModel):
    id: str
    full_name: str
    email: str
    model_config = {"from_attributes": True}


class CustomerOut(BaseModel):
    id: str
    workspace_id: str
    full_name: str
    instagram_username: Optional[str]
    phone: Optional[str]
    email: Optional[str]
    address: Optional[str]
    city: Optional[str]
    postal_code: Optional[str]
    status: str
    assigned_to: Optional[str]
    notes: Optional[str]
    total_orders: int
    total_spent: Decimal
    avg_order_value: Decimal
    first_contact: Optional[datetime]
    last_contact: Optional[datetime]
    last_order_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    tags: List[TagOut] = []
    assigned_staff: Optional[AssignedStaffOut] = None

    model_config = {"from_attributes": True}


class CustomerListOut(BaseModel):
    id: str
    full_name: str
    instagram_username: Optional[str]
    phone: Optional[str]
    status: str
    total_orders: int
    total_spent: Decimal
    last_order_at: Optional[datetime]
    created_at: datetime
    tags: List[TagOut] = []
    assigned_staff: Optional[AssignedStaffOut] = None

    model_config = {"from_attributes": True}


class PaginatedCustomers(BaseModel):
    items: List[CustomerListOut]
    total: int
    page: int
    size: int
    pages: int
