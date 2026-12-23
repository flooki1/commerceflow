import logging
from typing import Dict, Any, Optional, List
import httpx

logger = logging.getLogger("commerceflow.instagram_api")

GRAPH_API_VERSION = "v21.0"
GRAPH_API_BASE_URL = f"https://graph.facebook.com/{GRAPH_API_VERSION}"


class InstagramApiClient:
    @staticmethod
    def _parse_error(response: httpx.Response) -> str:
        try:
            data = response.json()
            err = data.get("error", {})
            msg = err.get("message") or err.get("error_user_msg") or str(err)
            code = err.get("code")
            return f"Meta API Error ({code}): {msg}"
        except Exception:
            return f"HTTP {response.status_code}: {response.text[:200]}"

    @classmethod
    async def verify_token(cls, access_token: str) -> Dict[str, Any]:
        """
        Verifies an Access Token against Meta Graph API.
        Attempts to detect connected Pages and Instagram Business Accounts.
        """
        clean_token = access_token.strip()
        headers = {"Authorization": f"Bearer {clean_token}"}

        async with httpx.AsyncClient(timeout=15.0) as client:
            try:
                # 1. Fetch user / app identity
                me_res = await client.get(f"{GRAPH_API_BASE_URL}/me?fields=id,name", headers=headers)
                if me_res.status_code != 200:
                    return {
                        "is_valid": False,
                        "error": cls._parse_error(me_res),
                        "details": None,
                    }
                me_data = me_res.json()

                # 2. Fetch connected Facebook Pages and linked Instagram Business Accounts
                accounts_res = await client.get(
                    f"{GRAPH_API_BASE_URL}/me/accounts?fields=id,name,access_token,instagram_business_account{{id,username,name,profile_picture_url,followers_count}}",
                    headers=headers,
                )
                
                pages = []
                ig_accounts = []
                primary_ig = None

                if accounts_res.status_code == 200:
                    accounts_data = accounts_res.json().get("data", [])
                    for page in accounts_data:
                        page_entry = {
                            "page_id": page.get("id"),
                            "page_name": page.get("name"),
                            "page_access_token": page.get("access_token"),
                        }
                        ig = page.get("instagram_business_account")
                        if ig:
                            ig_info = {
                                "id": ig.get("id"),
                                "username": ig.get("username"),
                                "name": ig.get("name"),
                                "profile_picture_url": ig.get("profile_picture_url"),
                                "followers_count": ig.get("followers_count"),
                                "linked_page_id": page.get("id"),
                                "linked_page_name": page.get("name"),
                            }
                            ig_accounts.append(ig_info)
                            if not primary_ig:
                                primary_ig = ig_info
                        pages.append(page_entry)

                # 3. If no IG via /me/accounts, try treating token directly as Page or IG token
                if not primary_ig:
                    direct_res = await client.get(
                        f"{GRAPH_API_BASE_URL}/me?fields=id,username,name,followers_count,media_count",
                        headers=headers,
                    )
                    if direct_res.status_code == 200:
                        direct_data = direct_res.json()
                        if "username" in direct_data or "media_count" in direct_data:
                            primary_ig = {
                                "id": direct_data.get("id"),
                                "username": direct_data.get("username"),
                                "name": direct_data.get("name"),
                                "followers_count": direct_data.get("followers_count", 0),
                            }
                            ig_accounts.append(primary_ig)

                return {
                    "is_valid": True,
                    "me": me_data,
                    "primary_instagram": primary_ig,
                    "instagram_accounts": ig_accounts,
                    "pages": pages,
                    "error": None,
                }
            except httpx.RequestError as exc:
                logger.error(f"Network error verifying token: {exc}")
                return {
                    "is_valid": False,
                    "error": f"خطای ارتباط با سرورهای متا (فیس‌بوک/اینستاگرام): {str(exc)}",
                    "details": None,
                }

    @classmethod
    async def fetch_media_comments(
        cls,
        instagram_account_id: str,
        access_token: str,
        limit: int = 15,
    ) -> Dict[str, Any]:
        """
        Fetches live recent posts and their comments from the real Instagram Business Account.
        """
        clean_token = access_token.strip()
        headers = {"Authorization": f"Bearer {clean_token}"}
        url = (
            f"{GRAPH_API_BASE_URL}/{instagram_account_id}/media"
            f"?fields=id,caption,media_type,media_url,permalink,timestamp,"
            f"comments{{id,text,username,timestamp,replies{{id,text,username,timestamp}}}}"
            f"&limit={limit}"
        )

        async with httpx.AsyncClient(timeout=20.0) as client:
            try:
                res = await client.get(url, headers=headers)
                if res.status_code != 200:
                    return {
                        "success": False,
                        "error": cls._parse_error(res),
                        "items": [],
                    }

                data = res.json().get("data", [])
                extracted_comments = []

                for post in data:
                    post_id = post.get("id")
                    caption = post.get("caption") or "پست اینستاگرام"
                    post_title = caption[:80] + ("..." if len(caption) > 80 else "")
                    
                    comments_container = post.get("comments", {}).get("data", [])
                    for c in comments_container:
                        extracted_comments.append({
                            "instagram_comment_id": c.get("id"),
                            "instagram_media_id": post_id,
                            "username": c.get("username", "instagram_user"),
                            "content": c.get("text", ""),
                            "post_title": post_title,
                            "timestamp": c.get("timestamp"),
                        })

                return {
                    "success": True,
                    "media_count": len(data),
                    "comments": extracted_comments,
                    "error": None,
                }
            except httpx.RequestError as exc:
                return {
                    "success": False,
                    "error": f"خطای شبکه در دریافت کامنت‌های اینستاگرام: {str(exc)}",
                    "comments": [],
                }

    @classmethod
    async def send_private_reply_dm(
        cls,
        sender_account_id: str,
        comment_id: str,
        message_text: str,
        access_token: str,
    ) -> Dict[str, Any]:
        """
        Sends a private DM reply to a user who commented on an Instagram post
        using Meta's Instagram Messaging API (Private Replies).
        """
        clean_token = access_token.strip()
        headers = {
            "Authorization": f"Bearer {clean_token}",
            "Content-Type": "application/json",
        }
        
        # Meta Instagram API endpoint for sending messages
        url = f"{GRAPH_API_BASE_URL}/{sender_account_id or 'me'}/messages"
        payload = {
            "recipient": {
                "comment_id": comment_id,
            },
            "message": {
                "text": message_text,
            },
        }

        async with httpx.AsyncClient(timeout=15.0) as client:
            try:
                res = await client.post(url, headers=headers, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    return {
                        "success": True,
                        "message_id": data.get("message_id") or data.get("id"),
                        "error": None,
                    }
                else:
                    err_msg = cls._parse_error(res)
                    logger.warning(f"Meta send_private_reply_dm failed: {err_msg}")
                    return {
                        "success": False,
                        "error": err_msg,
                    }
            except httpx.RequestError as exc:
                logger.error(f"Network error in send_private_reply_dm: {exc}")
                return {
                    "success": False,
                    "error": f"خطای شبکه در اتصال به API اینستاگرام: {str(exc)}",
                }

    @classmethod
    async def send_direct_message_to_user(
        cls,
        sender_account_id: str,
        recipient_id: str,
        message_text: str,
        access_token: str,
    ) -> Dict[str, Any]:
        """
        Sends a DM to an Instagram user using scoped ID.
        """
        clean_token = access_token.strip()
        headers = {
            "Authorization": f"Bearer {clean_token}",
            "Content-Type": "application/json",
        }
        url = f"{GRAPH_API_BASE_URL}/{sender_account_id or 'me'}/messages"
        payload = {
            "recipient": {
                "id": recipient_id,
            },
            "message": {
                "text": message_text,
            },
        }

        async with httpx.AsyncClient(timeout=15.0) as client:
            try:
                res = await client.post(url, headers=headers, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    return {
                        "success": True,
                        "message_id": data.get("message_id") or data.get("id"),
                        "error": None,
                    }
                else:
                    return {
                        "success": False,
                        "error": cls._parse_error(res),
                    }
            except httpx.RequestError as exc:
                return {
                    "success": False,
                    "error": f"خطای شبکه در اتصال به اینستاگرام: {str(exc)}",
                }
