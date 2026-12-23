from datetime import datetime
from typing import Optional
from sqlalchemy import String, Boolean, DateTime, ForeignKey, JSON, Text, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import BaseModel


class InstagramComment(BaseModel):
    __tablename__ = "instagram_comments"

    workspace_id: Mapped[str] = mapped_column(String(36), ForeignKey("workspaces.id"), nullable=False, index=True)
    # Instagram data
    instagram_comment_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    instagram_media_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    username: Mapped[str] = mapped_column(String(100), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    post_title: Mapped[str] = mapped_column(String(255), default="پست اینستاگرام")
    post_thumbnail: Mapped[str] = mapped_column(String(10), default="📷")
    # status: new, replied, ignored, archived
    status: Mapped[str] = mapped_column(String(20), default="new")
    auto_replied: Mapped[bool] = mapped_column(Boolean, default=False)
    reply_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    replied_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    replied_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    # Source: "webhook" (real from Instagram) or "simulation" or "manual" or "seed"
    source: Mapped[str] = mapped_column(String(20), default="seed")
    # Linked customer (if matched)
    customer_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("customers.id"), nullable=True)
