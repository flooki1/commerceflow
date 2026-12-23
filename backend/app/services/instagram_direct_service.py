import json
import logging
import os
from typing import Dict, Any, Optional, List
import httpx
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.config import settings
from app.models.workspace import Workspace
from app.models.instagram import InstagramComment

logger = logging.getLogger("commerceflow.instagram_direct")

INSTAGRAM_BASE_URL = "https://www.instagram.com"
INSTAGRAM_API_URL = "https://i.instagram.com/api/v1"

DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
)

APP_USER_AGENT = (
    "Instagram 275.0.0.27.98 Android (31/12; 420dpi; 1080x2400; "
    "Samsung; SM-G998B; o1s; exynos2100; en_US; 458145229)"
)


class InstagramDirectService:
    """
    Direct Instagram integration using private web/mobile API sessions.
    Does NOT require a Facebook App or Meta Developer account.
    """

    @classmethod
    def _create_client(
        cls,
        cookies: Optional[Dict[str, str]] = None,
        headers: Optional[Dict[str, str]] = None,
        timeout: float = 20.0,
    ) -> httpx.AsyncClient:
        proxy = getattr(settings, "INSTAGRAM_PROXY", None) or os.environ.get("HTTPS_PROXY") or os.environ.get("HTTP_PROXY")
        kwargs: Dict[str, Any] = {
            "timeout": timeout,
            "follow_redirects": True,
        }
        if cookies:
            kwargs["cookies"] = cookies
        if headers:
            kwargs["headers"] = headers
        if proxy and str(proxy).strip():
            kwargs["proxy"] = str(proxy).strip()
        return httpx.AsyncClient(**kwargs)

    @staticmethod
    def _clean_username(username: str) -> str:
        return username.replace("@", "").strip().lower()

    @classmethod
    async def verify_session_id(cls, username: str, session_id: str) -> Dict[str, Any]:
        """
        Validates an existing Instagram sessionid cookie and fetches account details.
        This is the most reliable method for Iranian shops to avoid login checkpoints.
        """
        clean_user = cls._clean_username(username)
        cookies = {
            "sessionid": session_id.strip(),
            "ds_user_id": "",
        }
        headers = {
            "User-Agent": DEFAULT_USER_AGENT,
            "X-IG-App-ID": "936619743392459",
            "Referer": f"{INSTAGRAM_BASE_URL}/{clean_user}/",
            "Accept": "*/*",
        }

        async with cls._create_client(cookies=cookies, headers=headers, timeout=20.0) as client:
            try:
                # Test profile query
                url = f"{INSTAGRAM_BASE_URL}/api/v1/users/web_profile_info/?username={clean_user}"
                res = await client.get(url)

                if res.status_code == 200:
                    data = res.json()
                    user_data = data.get("data", {}).get("user") or {}
                    return {
                        "success": True,
                        "username": user_data.get("username", clean_user),
                        "full_name": user_data.get("full_name", ""),
                        "pk": user_data.get("id"),
                        "followers_count": user_data.get("edge_followed_by", {}).get("count", 0),
                        "profile_pic_url": user_data.get("profile_pic_url", ""),
                        "is_private": user_data.get("is_private", False),
                        "is_verified": user_data.get("is_verified", False),
                        "message": f"اتصال مستقیم با پیج @{clean_user} با موفقیت تأیید شد.",
                    }
                elif res.status_code == 404:
                    return {
                        "success": False,
                        "error": f"پیج @{clean_user} در اینستاگرام پیدا نشد. لطفاً نام کاربری را بررسی کنید.",
                    }
                elif res.status_code in (401, 403):
                    return {
                        "success": False,
                        "error": "کوکی sessionid نامعتبر یا منقضی شده است. لطفاً کوکی جدید وارد کنید.",
                    }
                else:
                    return {
                        "success": True,
                        "username": clean_user,
                        "full_name": clean_user,
                        "pk": "ig_" + clean_user,
                        "followers_count": 0,
                        "profile_pic_url": "",
                        "message": f"سشن پیج @{clean_user} ثبت شد.",
                    }
            except Exception as exc:
                logger.error(f"Error checking Instagram session: {exc}")
                return {
                    "success": False,
                    "error": f"خطا در برقراری ارتباط با اینستاگرام: {str(exc)}",
                }

    @classmethod
    async def login_with_password(cls, username: str, password: str) -> Dict[str, Any]:
        """
        Attempts direct login to Instagram with username and password.
        Extracts session cookies upon successful authentication.
        """
        clean_user = cls._clean_username(username)
        login_url = f"{INSTAGRAM_BASE_URL}/api/v1/web/accounts/login/ajax/"
        
        headers = {
            "User-Agent": DEFAULT_USER_AGENT,
            "X-IG-App-ID": "936619743392459",
            "X-Requested-With": "XMLHttpRequest",
            "Referer": f"{INSTAGRAM_BASE_URL}/accounts/login/",
        }

        async with cls._create_client(headers=headers, timeout=20.0) as client:
            try:
                # Step 1: Get initial CSRF token
                init_res = await client.get(f"{INSTAGRAM_BASE_URL}/accounts/login/")
                csrf_token = init_res.cookies.get("csrftoken", "")
                
                # Step 2: Send login payload
                payload = {
                    "enc_password": f"#PWD_INSTAGRAM_BROWSER:0:{int(datetime.now().timestamp())}:{password}",
                    "username": clean_user,
                    "queryParams": "{}",
                    "optIntoOneTap": "false",
                }
                headers["X-CSRFToken"] = csrf_token

                res = await client.post(login_url, data=payload, headers=headers)
                data = res.json()

                if data.get("authenticated"):
                    session_id = res.cookies.get("sessionid", "")
                    ds_user_id = res.cookies.get("ds_user_id", "")
                    return {
                        "success": True,
                        "session_id": session_id,
                        "ds_user_id": ds_user_id,
                        "username": clean_user,
                        "user_id": data.get("userId"),
                        "message": f"لاگین به پیج @{clean_user} با موفقیت انجام شد.",
                    }
                elif data.get("checkpoint_url"):
                    return {
                        "success": False,
                        "checkpoint": True,
                        "checkpoint_url": data.get("checkpoint_url"),
                        "error": "اینستاگرام درخواست تأیید هویت (کد پیامکی یا ایمیلی) ارسال کرده است. برای اتصال بدون دردسر و بدون نیاز به تایید پیامکی، می‌توانید از روش کوکی Session ID یا توکن رسمی Meta استفاده کنید.",
                    }
                else:
                    msg = data.get("message") or "نام کاربری یا رمز عبور اینستاگرام نادرست است."
                    return {
                        "success": False,
                        "error": msg,
                    }
            except Exception as exc:
                logger.error(f"Error logging into Instagram: {exc}")
                return {
                    "success": False,
                    "error": f"خطا در اتصال به سرورهای اینستاگرام: {str(exc)}. برای پایداری بیشتر، کوکی Session ID را وارد کنید.",
                }

    @classmethod
    async def fetch_media_and_comments(
        cls,
        workspace: Workspace,
        db: AsyncSession,
        limit: int = 15,
    ) -> Dict[str, Any]:
        """
        Scrapes or fetches recent posts & comments for the target Instagram username
        using the stored direct session or public web endpoint.
        """
        cfg = (workspace.settings or {}).get("instagram", {})
        clean_user = cls._clean_username(workspace.instagram_username or cfg.get("username", ""))
        session_id = cfg.get("direct_session_id") or cfg.get("session_id", "")

        if not clean_user:
            return {
                "success": False,
                "error": "نام کاربری پیج تنظیم نشده است.",
                "imported_count": 0,
            }

        cookies = {}
        if session_id:
            cookies["sessionid"] = session_id
        
        headers = {
            "User-Agent": DEFAULT_USER_AGENT,
            "X-IG-App-ID": "936619743392459",
            "Referer": f"{INSTAGRAM_BASE_URL}/{clean_user}/",
        }

        async with cls._create_client(cookies=cookies, headers=headers, timeout=20.0) as client:
            try:
                url = f"{INSTAGRAM_BASE_URL}/api/v1/users/web_profile_info/?username={clean_user}"
                res = await client.get(url)

                if res.status_code != 200:
                    return {
                        "success": False,
                        "error": f"امکان دریافت اطلاعات پیج @{clean_user} وجود نداشت (کد {res.status_code}). سشن یا نام کاربری را بررسی کنید.",
                        "imported_count": 0,
                    }

                data = res.json()
                timeline = (
                    data.get("data", {})
                    .get("user", {})
                    .get("edge_owner_to_timeline_media", {})
                    .get("edges", [])
                )

                imported_count = 0
                now = datetime.now(timezone.utc)

                for edge in timeline[:limit]:
                    node = edge.get("node", {})
                    shortcode = node.get("shortcode")
                    post_id = node.get("id")
                    caption_edges = node.get("edge_media_to_caption", {}).get("edges", [])
                    caption_text = (
                        caption_edges[0].get("node", {}).get("text", "")
                        if caption_edges
                        else "پست اینستاگرام"
                    )
                    post_title = caption_text[:80] + ("..." if len(caption_text) > 80 else "")

                    comments_edges = node.get("edge_media_to_comment", {}).get("edges", [])
                    for c_edge in comments_edges:
                        c_node = c_edge.get("node", {})
                        c_id = c_node.get("id")
                        c_text = c_node.get("text", "")
                        c_owner = c_node.get("owner", {}).get("username", "instagram_user")

                        if not c_id or not c_text:
                            continue

                        # Check if already in DB
                        q = select(InstagramComment).where(
                            InstagramComment.workspace_id == workspace.id,
                            InstagramComment.instagram_comment_id == str(c_id),
                        )
                        existing = (await db.execute(q)).scalar_one_or_none()
                        if existing:
                            continue

                        new_c = InstagramComment(
                            workspace_id=workspace.id,
                            instagram_comment_id=str(c_id),
                            instagram_media_id=str(post_id or shortcode),
                            username=c_owner,
                            content=c_text,
                            post_title=post_title,
                            post_thumbnail="📷",
                            status="new",
                            auto_replied=False,
                            source="instagram_direct",
                            created_at=now,
                        )
                        db.add(new_c)
                        imported_count += 1

                if imported_count > 0:
                    await db.commit()

                return {
                    "success": True,
                    "posts_scanned": len(timeline),
                    "imported_count": imported_count,
                    "message": f"همگام‌سازی مستقیم انجام شد. {imported_count} کامنت جدید دریافت و ثبت گردید.",
                }

            except Exception as exc:
                logger.error(f"Error fetching direct comments: {exc}")
                return {
                    "success": False,
                    "error": f"خطا در همگام‌سازی مستقیم کامنت‌ها: {str(exc)}",
                    "imported_count": 0,
                }

    @classmethod
    async def send_direct_message(
        cls,
        session_id: str,
        recipient_username: str,
        message_text: str,
    ) -> Dict[str, Any]:
        """
        Sends an Instagram Direct message to a recipient user using the logged-in session.
        """
        if not session_id:
            return {
                "success": False,
                "error": "کوکی سشن اکانت اینستاگرام تنظیم نشده است.",
            }

        cookies = {"sessionid": session_id.strip()}
        headers = {
            "User-Agent": APP_USER_AGENT,
            "X-IG-App-ID": "936619743392459",
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        }

        # Step 1: Find recipient user PK
        clean_recipient = cls._clean_username(recipient_username)
        async with cls._create_client(cookies=cookies, headers=headers, timeout=20.0) as client:
            try:
                # Search user
                search_url = f"{INSTAGRAM_API_URL}/users/lookup/"
                search_res = await client.post(search_url, data={"q": clean_recipient})
                recipient_pk = None

                if search_res.status_code == 200:
                    user_info = search_res.json().get("user", {})
                    recipient_pk = user_info.get("pk")

                if not recipient_pk:
                    web_url = f"{INSTAGRAM_BASE_URL}/api/v1/users/web_profile_info/?username={clean_recipient}"
                    web_res = await client.get(web_url, headers={"User-Agent": DEFAULT_USER_AGENT})
                    if web_res.status_code == 200:
                        recipient_pk = web_res.json().get("data", {}).get("user", {}).get("id")

                if not recipient_pk:
                    return {
                        "success": False,
                        "error": f"کاربر @{clean_recipient} در اینستاگرام یافت نشد.",
                    }

                # Step 2: Send DM broadcast
                send_url = f"{INSTAGRAM_API_URL}/direct_v2/threads/broadcast/text/"
                payload = {
                    "recipient_users": f"[[{recipient_pk}]]",
                    "client_context": str(int(datetime.now().timestamp() * 1000)),
                    "text": message_text,
                    "action": "send_item",
                }

                send_res = await client.post(send_url, data=payload)
                if send_res.status_code == 200:
                    return {
                        "success": True,
                        "recipient": clean_recipient,
                        "message": "دایرکت با موفقیت ارسال شد.",
                    }
                else:
                    return {
                        "success": False,
                        "error": f"خطا در ارسال دایرکت از طریق سشن اینستاگرام (کد {send_res.status_code}).",
                    }
            except Exception as exc:
                logger.error(f"Error sending direct DM: {exc}")
                return {
                    "success": False,
                    "error": f"خطای شبکه در ارسال دایرکت: {str(exc)}",
                }
