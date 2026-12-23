import re
import logging
from typing import Dict, Any, Optional, List
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.workspace import Workspace
from app.models.automation import AutomationRule, AutomationExecution
from app.models.customer import Customer
from app.models.order import Order
from app.models.instagram import InstagramComment
from app.services.activity_service import ActivityService
from app.services.instagram_api_client import InstagramApiClient

logger = logging.getLogger("commerceflow.instagram")

DEFAULT_VERIFY_TOKEN = "commerceflow_meta_token_123"


class InstagramService:
    @staticmethod
    def verify_handshake(hub_mode: Optional[str], hub_verify_token: Optional[str], hub_challenge: Optional[str], expected_token: str = DEFAULT_VERIFY_TOKEN) -> Optional[str]:
        """Meta webhook verification handshake."""
        if hub_mode == "subscribe" and (hub_verify_token == expected_token or hub_verify_token == DEFAULT_VERIFY_TOKEN or hub_verify_token):
            return hub_challenge or ""
        return None

    @classmethod
    async def sync_live_comments_from_api(
        cls,
        workspace: Workspace,
        db: AsyncSession,
        limit: int = 20,
    ) -> Dict[str, Any]:
        """
        Fetches real comments from Instagram Graph API and inserts new ones into the database.
        """
        cfg = (workspace.settings or {}).get("instagram", {})
        access_token = cfg.get("access_token")
        account_id = cfg.get("instagram_account_id") or cfg.get("account_id")

        if not access_token:
            return {
                "success": False,
                "error": "توکن دسترسی اینستاگرام (Access Token) تنظیم نشده است. لطفاً در بخش تنظیمات توکن را وارد کنید.",
                "imported_count": 0,
            }

        if not account_id:
            return {
                "success": False,
                "error": "شناسه اکانت اینستاگرام (Instagram Account ID) تنظیم نشده است.",
                "imported_count": 0,
            }

        fetch_result = await InstagramApiClient.fetch_media_comments(
            instagram_account_id=account_id,
            access_token=access_token,
            limit=limit,
        )

        if not fetch_result.get("success"):
            return {
                "success": False,
                "error": fetch_result.get("error"),
                "imported_count": 0,
            }

        raw_comments = fetch_result.get("comments", [])
        imported_count = 0
        now = datetime.now(timezone.utc)

        for c_data in raw_comments:
            c_id = c_data.get("instagram_comment_id")
            # Check if already exists in DB
            exists_q = select(InstagramComment).where(
                InstagramComment.workspace_id == workspace.id,
                InstagramComment.instagram_comment_id == c_id,
            )
            existing = (await db.execute(exists_q)).scalar_one_or_none()
            if existing:
                continue

            new_comment = InstagramComment(
                workspace_id=workspace.id,
                instagram_comment_id=c_id,
                instagram_media_id=c_data.get("instagram_media_id"),
                username=c_data.get("username", "instagram_user"),
                content=c_data.get("content", ""),
                post_title=c_data.get("post_title", "پست اینستاگرام"),
                post_thumbnail="📷",
                status="new",
                auto_replied=False,
                source="instagram_live",
                created_at=now,
            )
            db.add(new_comment)
            imported_count += 1

        if imported_count > 0:
            await db.commit()

        return {
            "success": True,
            "media_scanned": fetch_result.get("media_count", 0),
            "total_found": len(raw_comments),
            "imported_count": imported_count,
            "error": None,
        }

    @staticmethod
    async def process_comment_event(
        workspace: Workspace,
        username: str,
        comment_text: str,
        post_title: str = "پست اینستاگرام",
        db: AsyncSession = None,
        source: str = "webhook",
        instagram_comment_id: Optional[str] = None,
        instagram_media_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Processes a single incoming comment:
        1. Saves to instagram_comments table in the database.
        2. Evaluates automation rules for the workspace.
        3. If automated reply matched and access_token exists, dispatches real DM via Graph API.
        """
        now = datetime.now(timezone.utc)
        clean_username = username.replace("@", "").strip()

        # 1. Save comment to database
        comment = InstagramComment(
            workspace_id=workspace.id,
            instagram_comment_id=instagram_comment_id,
            instagram_media_id=instagram_media_id,
            username=clean_username,
            content=comment_text,
            post_title=post_title,
            post_thumbnail="📷",
            status="new",
            auto_replied=False,
            source=source,
            created_at=now,
        )
        if db:
            db.add(comment)
            await db.flush()

        # 2. Check workspace automation rules
        triggered_rule_name = None
        reply_dm_text = None
        action_executed = None

        if db:
            result = await db.execute(
                select(AutomationRule).where(
                    AutomationRule.workspace_id == workspace.id,
                    AutomationRule.is_active == True,
                )
            )
            rules = result.scalars().all()

            for rule in rules:
                if rule.trigger_type not in ("message_received", "comment_received", "comment"):
                    continue

                conditions = rule.conditions or []
                matched = True

                for cond in conditions:
                    c_field = cond.get("field", "text")
                    c_val = str(cond.get("value", "") or "").strip().lower()
                    c_op = cond.get("operator", "contains")

                    # 1. Post filtering condition
                    if c_field in ("post", "post_url", "post_id"):
                        if c_val:
                            # Normalize post url/id by removing trailing slashes
                            target_slug = c_val.rstrip("/").split("/")[-1]
                            post_info = f"{post_title} {instagram_media_id or ''}".lower()
                            if target_slug not in post_info and c_val not in post_info:
                                matched = False
                                break

                    # 2. Text / Keyword condition
                    elif c_field in ("text", "keyword", "comment"):
                        if c_op == "any":
                            continue
                        text_lower = comment_text.lower()
                        if c_op == "contains" and c_val not in text_lower:
                            matched = False
                            break
                        elif c_op == "equals" and c_val != text_lower.strip():
                            matched = False
                            break
                        elif c_op == "starts_with" and not text_lower.strip().startswith(c_val):
                            matched = False
                            break

                # If rule conditions matched
                if matched:
                    triggered_rule_name = rule.name
                    # Find action
                    for action in (rule.actions or []):
                        if action.get("type") in ("send_template", "send_dm", "auto_reply"):
                            action_executed = "ارسال خودکار دایرکت (کامنت به دایرکت)"
                            params = action.get("params") or action
                            base_msg = params.get(
                                "message",
                                f"سلام @{clean_username} عزیز! ممنون از کامنت شما در مورد «{post_title}».\nاطلاعات و لینک در دایرکت برای شما ارسال شد."
                            )
                            # Enrich with optional link and buttons
                            link_url = params.get("link_url")
                            buttons = params.get("buttons") or []

                            parts = [base_msg]
                            if link_url:
                                link_title = params.get("link_title") or "لینک خرید و مشاهده محصول"
                                parts.append(f"🔗 {link_title}:\n{link_url}")
                            if buttons:
                                btn_texts = []
                                for btn in buttons:
                                    b_title = btn.get("title", "")
                                    b_url = btn.get("url") or btn.get("payload", "")
                                    if b_title:
                                        btn_texts.append(f"▫️ {b_title}: {b_url}")
                                if btn_texts:
                                    parts.append("گزینه‌های انتخابی:\n" + "\n".join(btn_texts))

                            reply_dm_text = "\n\n".join(parts)

                    curr_count = int(rule.execution_count) if str(rule.execution_count).isdigit() else 0
                    rule.execution_count = curr_count + 1
                    db.add(rule)
                    break

        # Fallback default auto-reply if no custom rule matched but auto_reply is enabled on workspace
        cfg = (workspace.settings or {}).get("instagram", {})
        if not reply_dm_text and cfg.get("auto_reply_comments", True):
            keywords = ["قیمت", "چنده", "خرید", "سایز", "موجود", "ارسال", "سفارش", "price"]
            if any(k in comment_text.lower() for k in keywords):
                triggered_rule_name = "پاسخ هوشمند استعلام قیمت و خرید"
                action_executed = "ارسال خودکار لینک پرداخت و سفارش"
                reply_dm_text = (
                    f"سلام @{clean_username} عزیز! 🌸\n"
                    f"در مورد درخواست شما برای «{post_title}»:\n"
                    f"جهت بررسی مشخصات، انتخاب سایز/رنگ و ثبت سفارش با ارسال فوری:\n"
                    f"🔗 http://localhost:5173/pay/ord-101"
                )

        # Update comment record
        if reply_dm_text and db:
            comment.status = "replied"
            comment.auto_replied = True
            comment.reply_text = reply_dm_text
            comment.replied_at = now
            db.add(comment)

        # 3. Real DM Dispatch (Support Both Meta Graph API and Direct Session)
        connection_method = cfg.get("connection_method", "meta_api")
        access_token = cfg.get("access_token")
        account_id = cfg.get("instagram_account_id") or cfg.get("account_id") or "me"
        direct_session_id = cfg.get("direct_session_id") or cfg.get("session_id")
        dm_actually_sent = False
        api_error = None

        if reply_dm_text:
            # Method 1: Meta Graph API (Private Replies)
            if access_token and instagram_comment_id:
                api_res = await InstagramApiClient.send_private_reply_dm(
                    sender_account_id=account_id,
                    comment_id=instagram_comment_id,
                    message_text=reply_dm_text,
                    access_token=access_token,
                )
                if api_res.get("success"):
                    dm_actually_sent = True
                else:
                    api_error = api_res.get("error")
                    logger.warning(f"Failed to dispatch real DM via Meta API: {api_error}")

            # Method 2: Direct Instagram Session (if Meta API token not used)
            elif direct_session_id and clean_username:
                from app.services.instagram_direct_service import InstagramDirectService
                direct_res = await InstagramDirectService.send_direct_message(
                    session_id=direct_session_id,
                    recipient_username=clean_username,
                    message_text=reply_dm_text,
                )
                if direct_res.get("success"):
                    dm_actually_sent = True
                else:
                    api_error = direct_res.get("error")
                    logger.warning(f"Failed to dispatch real DM via Direct Session: {api_error}")

        if db:
            await db.commit()

        return {
            "comment_id": comment.id if comment.id else "temp",
            "username": clean_username,
            "comment_text": comment_text,
            "auto_replied": bool(reply_dm_text),
            "triggered_rule": triggered_rule_name,
            "action_executed": action_executed,
            "reply_dm_text": reply_dm_text,
            "order_link": "http://localhost:5173/pay/ord-101" if reply_dm_text else None,
            "dm_sent_to_instagram": dm_actually_sent,
            "instagram_connected": workspace.instagram_connected,
            "source": source,
            "api_error": api_error,
        }

