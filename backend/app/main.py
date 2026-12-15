"""FastAPI application entry point for DeepShield AI (API + Built React SPA)."""

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import (
    APP_NAME,
    APP_TAGLINE,
    APP_VERSION,
    CORS_ORIGINS,
    FRONTEND_DIST_DIR,
    TEMP_UPLOAD_DIR,
)
from app.database import init_db
from app.routes import analysis, demo, health, history, reports
from app.services.demo_service import ensure_demo_assets


def _cleanup_stale_temp_uploads() -> None:
    """Remove any leftover temporary files on startup."""
    if not TEMP_UPLOAD_DIR.exists():
        return
    for item in TEMP_UPLOAD_DIR.iterdir():
        if item.is_file():
            try:
                item.unlink()
            except OSError:
                pass


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema, clean stale temp files, and prepare demo assets."""
    _cleanup_stale_temp_uploads()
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

# Register all backend API routes before SPA static fallback
app.include_router(health.router)
app.include_router(analysis.router)
app.include_router(history.router)
app.include_router(reports.router)
app.include_router(demo.router)

_frontend_root = FRONTEND_DIST_DIR.resolve()
_frontend_index = _frontend_root / "index.html"
_frontend_assets = _frontend_root / "assets"

if _frontend_assets.exists() and _frontend_assets.is_dir():
    app.mount("/assets", StaticFiles(directory=str(_frontend_assets)), name="frontend-assets")


@app.get("/", include_in_schema=False)
def serve_root():
    """Serve the React SPA entrypoint when built, or API status metadata in backend-only dev mode."""
    if _frontend_index.exists():
        return FileResponse(str(_frontend_index))
    return {
        "name": APP_NAME,
        "tagline": APP_TAGLINE,
        "version": APP_VERSION,
        "docs": "/docs",
    }


@app.get("/{full_path:path}", include_in_schema=False)
def serve_spa(full_path: str):
    """Serve static frontend files if present, or fall back to index.html for SPA client routes."""
    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found.")

    if not _frontend_index.exists():
        raise HTTPException(status_code=404, detail="Frontend build not found.")

    candidate = (_frontend_root / full_path).resolve()
    if candidate.is_relative_to(_frontend_root) and candidate.is_file():
        return FileResponse(str(candidate))

    return FileResponse(str(_frontend_index))
