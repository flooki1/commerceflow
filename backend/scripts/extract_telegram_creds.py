"""
Automated Telegram API ID and API HASH Extractor using Playwright.

This script logs into https://my.telegram.org, navigates to "API development tools",
and automatically extracts the API_ID and API_HASH for any account,
handling the code verification prompt securely.
"""

import sys
import re
import asyncio
from typing import Optional, Dict
from playwright.async_api import async_playwright


async def extract_telegram_api_credentials(phone: str, code_callback=None) -> Dict[str, Optional[str]]:
    """
    Automates my.telegram.org login and extracts api_id and api_hash.
    
    :param phone: Phone number with country code (e.g. +989123456789)
    :param code_callback: Async or sync callable that returns the Telegram login code.
                          If None, prompts via stdin.
    :return: dict with {"api_id": str, "api_hash": str, "app_title": str}
    """
    clean_phone = phone.strip().replace(" ", "").replace("-", "")
    if not clean_phone.startswith("+"):
        clean_phone = f"+{clean_phone}"

    print(f"[*] Starting Playwright browser to automate my.telegram.org for {clean_phone}...")

    async with async_playwright() as p:
        # Launch browser in headless mode (or headless=False for visual debugging)
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
        )
        page = await context.new_page()

        try:
            # 1. Navigate to my.telegram.org
            print("[*] Navigating to https://my.telegram.org/auth...")
            await page.goto("https://my.telegram.org/auth", timeout=30000, wait_until="domcontentloaded")

            # 2. Fill phone number
            await page.wait_for_selector("#my_login_phone", timeout=15000)
            await page.fill("#my_login_phone", clean_phone)
            await page.click("button:has-text('Next')")

            # 3. Wait for password/code input field
            print("[*] Waiting for code sent by Telegram official service...")
            await page.wait_for_selector("#my_password", timeout=20000)

            # Get code from callback or stdin
            if code_callback:
                if asyncio.iscoroutinefunction(code_callback):
                    code = await code_callback()
                else:
                    code = code_callback()
            else:
                code = input(f"[?] Enter the Telegram web login code sent to {clean_phone}: ").strip()

            await page.fill("#my_password", code)
            await page.click("button:has-text('Sign In')")

            # 4. Wait for redirection or dashboard
            await page.wait_for_load_state("networkidle", timeout=15000)

            # Check if login was successful
            current_url = page.url
            if "apps" not in current_url:
                # Click on "API development tools" link
                api_link = page.locator("a[href*='apps']")
                if await api_link.count() > 0:
                    await api_link.first.click()
                    await page.wait_for_load_state("networkidle")
                else:
                    await page.goto("https://my.telegram.org/apps", timeout=20000)

            # 5. Check if App exists or needs creation
            app_title_input = page.locator("#app_title")
            if await app_title_input.count() > 0:
                print("[*] Creating a new App configuration on my.telegram.org...")
                await page.fill("#app_title", "CommerceFlow Client")
                await page.fill("#app_shortname", "cflowapp")
                await page.click("button:has-text('Create application')")
                await page.wait_for_load_state("networkidle")

            # 6. Extract api_id and api_hash from page
            content = await page.content()

            api_id_match = re.search(r"<strong>App api_id:</strong>\s*<span[^>]*>(\d+)</span>", content)
            if not api_id_match:
                api_id_match = re.search(r"api_id.*?(\d{5,10})", content, re.IGNORECASE)

            api_hash_match = re.search(r"<strong>App api_hash:</strong>\s*<span[^>]*>([a-f0-9]{32})</span>", content)
            if not api_hash_match:
                api_hash_match = re.search(r"api_hash.*?([a-f0-9]{32})", content, re.IGNORECASE)

            api_id = api_id_match.group(1) if api_id_match else None
            api_hash = api_hash_match.group(1) if api_hash_match else None

            if api_id and api_hash:
                print("\n" + "=" * 50)
                print(f"[SUCCESS] Credentials successfully extracted!")
                print(f"API_ID:   {api_id}")
                print(f"API_HASH: {api_hash}")
                print("=" * 50 + "\n")
                return {
                    "success": True,
                    "api_id": api_id,
                    "api_hash": api_hash,
                }
            else:
                print("[-] Could not parse api_id/api_hash. Raw page content preview:")
                print(content[:500])
                return {"success": False, "error": "Could not locate api_id or api_hash elements"}

        except Exception as e:
            print(f"[-] Playwright Error during extraction: {e}")
            return {"success": False, "error": str(e)}
        finally:
            await browser.close()


if __name__ == "__main__":
    if len(sys.argv) > 1:
        phone_arg = sys.argv[1]
    else:
        phone_arg = input("Enter your Telegram phone number (e.g. +989123456789): ").strip()

    asyncio.run(extract_telegram_api_credentials(phone_arg))
