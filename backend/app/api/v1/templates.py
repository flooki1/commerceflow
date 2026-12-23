from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.conversation import MessageTemplate
from app.models.workspace import Workspace
from app.models.user import User

router = APIRouter(prefix="/templates", tags=["templates"])


class TemplateCreate(BaseModel):
    name: str
    category: str = "general"
    content: str


class TemplateOut(BaseModel):
    id: str
    name: str
    category: str
    content: str
    variables: Optional[list] = []
    is_active: bool

    model_config = {"from_attributes": True}


@router.get("", response_model=List[TemplateOut])
async def list_templates(
    category: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    query = select(MessageTemplate).where(
        MessageTemplate.workspace_id == workspace.id,
        MessageTemplate.is_active == True,
    )
    if category:
        query = query.where(MessageTemplate.category == category)

    result = await db.execute(query.order_by(MessageTemplate.category, MessageTemplate.name))
    return [TemplateOut.model_validate(t) for t in result.scalars().all()]


@router.post("", response_model=TemplateOut, status_code=201)
async def create_template(
    body: TemplateCreate,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    # extract {{variable}}
    import re
    variables = re.findall(r"\{\{([a-zA-Z0-9_]+)\}\}", body.content)

    t = MessageTemplate(
        workspace_id=workspace.id,
        name=body.name,
        category=body.category,
        content=body.content,
        variables=variables,
        created_by=current_user.id,
    )
    db.add(t)
    await db.commit()
    await db.refresh(t)
    return TemplateOut.model_validate(t)


@router.delete("/{template_id}", status_code=204)
async def delete_template(
    template_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    result = await db.execute(
        select(MessageTemplate).where(
            MessageTemplate.id == template_id,
            MessageTemplate.workspace_id == workspace.id,
        )
    )
    t = result.scalar_one_or_none()
    if t:
        await db.delete(t)
        await db.commit()
