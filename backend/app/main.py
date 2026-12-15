"""FastAPI application entry point for DeepShield AI."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import APP_NAME, APP_TAGLINE, APP_VERSION, CORS_ORIGINS
from app.database import init_db
from app.routes import analysis, demo, health, history, reports
from app.services.demo_service import ensure_demo_assets


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema and synthetic demo assets on startup."""
    init_db()
    try:
        ensure_demo_assets()
    except Exception:
        # Non-fatal if video codecs are restricted; generated lazily on demand
        pass
    yield


app = FastAPI(
    title=APP_NAME,
    description=APP_TAGLINE,
    version=APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(analysis.router)
app.include_router(history.router)
app.include_router(reports.router)
app.include_router(demo.router)


@app.get("/")
def root():
    return {
        "name": APP_NAME,
        "tagline": APP_TAGLINE,
        "version": APP_VERSION,
        "docs": "/docs",
    }
