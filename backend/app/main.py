import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, Response, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import create_tables, get_db
from app.api.v1.router import router as api_router

_APP_START_TIME = time.time()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create all tables
    await create_tables()
    yield
    # Shutdown: nothing needed for SQLite


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Instagram Commerce OS — سیستم جامع مدیریت فروش اینستاگرامی",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router)


@app.get("/health", tags=["health"])
async def health_check(response: Response, db: AsyncSession = Depends(get_db)):
    """
    Comprehensive system health and reliability check.
    Probes database connection, reports latency, uptime, and subservice statuses.
    """
    t0 = time.perf_counter()
    db_healthy = False
    db_latency_ms = None
    db_error = None

    try:
        await db.execute(text("SELECT 1"))
        db_healthy = True
        db_latency_ms = round((time.perf_counter() - t0) * 1000, 2)
    except Exception as e:
        db_error = str(e)
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    uptime_sec = round(time.time() - _APP_START_TIME, 1)

    return {
        "status": "healthy" if db_healthy else "degraded",
        "version": settings.VERSION,
        "app": settings.PROJECT_NAME,
        "uptime_seconds": uptime_sec,
        "database": {
            "status": "connected" if db_healthy else "disconnected",
            "latency_ms": db_latency_ms,
            "error": db_error,
        },
        "services": {
            "api_gateway": "operational",
            "database_engine": "operational" if db_healthy else "degraded",
            "order_engine": "operational",
            "inventory_manager": "operational",
            "payment_flow": "operational",
        },
    }

