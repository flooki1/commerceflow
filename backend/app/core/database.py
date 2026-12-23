import os
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings

# Ensure data directory exists for SQLite
os.makedirs("data", exist_ok=True)

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {},
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def create_tables():
    """Create all tables - used in development."""
    from sqlalchemy import text
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        migration_statements = [
            "ALTER TABLE payments ADD COLUMN ocr_data JSON;",
            "ALTER TABLE conversations ADD COLUMN channel VARCHAR(30) DEFAULT 'instagram';",
            "ALTER TABLE conversations ADD COLUMN telegram_chat_id VARCHAR(100);",
            "ALTER TABLE messages ADD COLUMN telegram_message_id VARCHAR(100);",
            "ALTER TABLE customers ADD COLUMN telegram_username VARCHAR(100);",
            "ALTER TABLE customers ADD COLUMN telegram_chat_id VARCHAR(100);",
        ]
        for stmt in migration_statements:
            try:
                await conn.execute(text(stmt))
            except Exception:
                pass  # column already exists or table freshly created with column

    # Ensure default superuser admin and workspace always exist
    async with AsyncSessionLocal() as session:
        from app.models.user import User
        from app.models.workspace import Workspace, TeamMember
        from app.core.security import get_password_hash
        from sqlalchemy import select

        try:
            res = await session.execute(select(User).where(User.email == "admin@demo.com"))
            admin = res.scalar_one_or_none()
            if not admin:
                admin = User(
                    email="admin@demo.com",
                    password_hash=get_password_hash("Demo1234!"),
                    full_name="مدیر کل سیستم",
                    is_active=True,
                    is_superuser=True,
                    is_verified=True,
                )
                session.add(admin)
                await session.flush()

                ws = Workspace(
                    name="فروشگاه اصلی",
                    slug="demo",
                    owner_id=admin.id,
                    plan="enterprise",
                )
                session.add(ws)
                await session.flush()

                member = TeamMember(
                    workspace_id=ws.id,
                    user_id=admin.id,
                    role="owner",
                    is_active=True,
                )
                session.add(member)
                await session.commit()
        except Exception:
            await session.rollback()
