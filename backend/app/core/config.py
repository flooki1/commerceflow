import os
from pydantic import field_validator
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    PROJECT_NAME: str = "CommerceFlow"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    SECRET_KEY: str = "dev-secret-key-change-in-production-min-32-chars"
    JWT_SECRET_KEY: str = "dev-jwt-secret-change-in-production-min-32-chars"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    DATABASE_URL: str = "sqlite+aiosqlite:///./data/commerceflow.db"

    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/1"

    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://localhost:80,http://localhost,http://127.0.0.1:5173,http://127.0.0.1:8000,http://localhost:8000"

    RATE_LIMIT_REQUESTS: int = 100
    RATE_LIMIT_PERIOD: int = 60

    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_SIZE_MB: int = 10

    # Telegram MTProto (Userbot) - Official Telegram Client Credentials by default
    TELEGRAM_API_ID: int = 2040
    TELEGRAM_API_HASH: str = "b18441a1bcdf3ed7f6c10d759ab368b0"

    SEED_ADMIN_EMAIL: str = "admin@demo.com"
    SEED_ADMIN_PASSWORD: str = "Demo1234!"
    SEED_WORKSPACE_NAME: str = "فروشگاه دمو"
    SEED_WORKSPACE_SLUG: str = "demo"

    @field_validator("DEBUG", mode="before")
    @classmethod
    def _parse_debug(cls, v):
        # Some shells/tools export a global DEBUG=release which is not a boolean.
        # Accept common conventions instead of crashing on startup.
        if isinstance(v, str):
            return v.strip().lower() in {"1", "true", "yes", "on", "debug"}
        return v

    @property
    def allowed_origins_list(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    model_config = {"env_file": ".env", "case_sensitive": True, "extra": "ignore"}


settings = Settings()
