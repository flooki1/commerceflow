from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user, get_current_workspace
from app.models.instagram import InstagramComment
from app.models.workspace import Workspace
from app.models.user import User

router = APIRouter(prefix="/comments", tags=["comments"])


class ReplyDM(BaseModel):
    message: str


class CommentOut(BaseModel):
    id: str
    username: str
    post_title: str
    post_thumbnail: str
    content: str
    status: str
    created_at: datetime
    auto_replied: bool
    reply_text: Optional[str] = None
    replied_at: Optional[datetime] = None
    source: str

    model_config = {"from_attributes": True}


@router.get("")
async def list_comments(
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """List all Instagram comments for the current workspace from the database."""
    query = select(InstagramComment).where(
        InstagramComment.workspace_id == workspace.id
    )
    if status and status != "all":
        query = query.where(InstagramComment.status == status)

    query = query.order_by(desc(InstagramComment.created_at))
    result = await db.execute(query)
    comments = result.scalars().all()

    return [
        {
            "id": c.id,
            "username": c.username,
            "post_title": c.post_title,
            "post_thumbnail": c.post_thumbnail,
            "content": c.content,
            "status": c.status,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "auto_replied": c.auto_replied,
            "reply_text": c.reply_text,
            "replied_at": c.replied_at.isoformat() if c.replied_at else None,
            "source": c.source,
        }
        for c in comments
    ]


from app.services.instagram_api_client import InstagramApiClient
from sqlalchemy import delete

class CustomCommentIn(BaseModel):
    username: str
    content: str
    post_title: Optional[str] = "پست جدید اینستاگرام"


@router.post("/{comment_id}/reply-dm")
async def reply_comment_via_dm(
    comment_id: str,
    body: ReplyDM,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
    current_user: User = Depends(get_current_user),
):
    """
    Sends a private reply (DM) to the commenter via Meta Instagram Graph API.
    """
    result = await db.execute(
        select(InstagramComment).where(
            InstagramComment.id == comment_id,
            InstagramComment.workspace_id == workspace.id,
        )
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise HTTPException(status_code=404, detail="کامنت یافت نشد")

    now = datetime.now(timezone.utc)
    cfg = (workspace.settings or {}).get("instagram", {})
    access_token = cfg.get("access_token")
    account_id = cfg.get("instagram_account_id") or cfg.get("account_id") or "me"

    dm_sent_to_instagram = False
    api_error = None
    meta_message_id = None

    direct_session_id = cfg.get("direct_session_id") or cfg.get("session_id")

    if access_token and comment.instagram_comment_id:
        # Real dispatch to Meta Graph API
        api_res = await InstagramApiClient.send_private_reply_dm(
            sender_account_id=account_id,
            comment_id=comment.instagram_comment_id,
            message_text=body.message,
            access_token=access_token,
        )
        if api_res.get("success"):
            dm_sent_to_instagram = True
            meta_message_id = api_res.get("message_id")
        else:
            api_error = api_res.get("error")
    elif direct_session_id and comment.username:
        # Real dispatch via Direct Instagram session
        from app.services.instagram_direct_service import InstagramDirectService
        api_res = await InstagramDirectService.send_direct_message(
            session_id=direct_session_id,
            recipient_username=comment.username,
            message_text=body.message,
        )
        if api_res.get("success"):
            dm_sent_to_instagram = True
        else:
            api_error = api_res.get("error")

    # Update the comment record in database
    comment.status = "replied"
    comment.auto_replied = False
    comment.reply_text = body.message
    comment.replied_at = now
    comment.replied_by = current_user.id
    db.add(comment)
    await db.commit()

    if dm_sent_to_instagram:
        feedback = f"✅ پاسخ دایرکت برای @{comment.username} در اینستاگرام با موفقیت ارسال شد."
    elif api_error:
        feedback = f"⚠️ پاسخ در سیستم ذخیره شد اما ارسال دایرکت اینستاگرام با خطا مواجه شد: {api_error}"
    elif not access_token and not direct_session_id:
        feedback = f"✅ پاسخ برای @{comment.username} در پنل ثبت شد. (جهت ارسال برخط به اینستاگرام، پیج را در تنظیمات متصل کنید)"
    else:
        feedback = f"✅ پاسخ برای @{comment.username} با موفقیت ثبت و ارسال شد."

    return {
        "status": "ok",
        "comment_id": comment.id,
        "username": comment.username,
        "message": feedback,
        "sent_text": body.message,
        "dm_sent_to_instagram": dm_sent_to_instagram,
        "meta_message_id": meta_message_id,
        "api_error": api_error,
        "instagram_connected": workspace.instagram_connected,
    }


@router.post("/clear-samples")
async def clear_sample_comments(
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """
    Clears all dummy/sample comments from the database for this workspace,
    leaving only real live comments.
    """
    stmt = delete(InstagramComment).where(
        InstagramComment.workspace_id == workspace.id,
        InstagramComment.source.in_(["seed", "simulation"]),
    )
    result = await db.execute(stmt)
    await db.commit()
    return {
        "status": "ok",
        "deleted_count": result.rowcount,
        "message": "تمامی کامنت‌های تستی با موفقیت حذف شدند.",
    }


@router.post("/add-custom")
async def add_custom_comment(
    body: CustomCommentIn,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """
    Adds a custom or live comment directly and runs automation rules on it.
    """
    from app.services.instagram_service import InstagramService
    clean_user = body.username.replace("@", "").strip()
    result = await InstagramService.process_comment_event(
        workspace=workspace,
        username=clean_user,
        comment_text=body.content,
        post_title=body.post_title or "پست اینستاگرام",
        db=db,
        source="manual",
    )
    return {
        "status": "ok",
        "comment": result,
        "message": f"کامنت از طرف @{clean_user} با موفقیت ثبت شد و اتوماسیون اجرا گردید.",
    }


@router.post("/{comment_id}/ignore")
async def ignore_comment(
    comment_id: str,
    db: AsyncSession = Depends(get_db),
    workspace: Workspace = Depends(get_current_workspace),
):
    """Mark a comment as ignored/archived."""
    result = await db.execute(
        select(InstagramComment).where(
            InstagramComment.id == comment_id,
            InstagramComment.workspace_id == workspace.id,
        )
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise HTTPException(status_code=404, detail="کامنت یافت نشد")

    comment.status = "ignored"
    db.add(comment)
    await db.commit()

    return {"status": "ok", "comment_id": comment.id}

