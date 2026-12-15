"""Health check, engine status, and application settings endpoints."""

from fastapi import APIRouter, HTTPException

from app.config import (
    APP_NAME,
    APP_TAGLINE,
    APP_VERSION,
    MAX_IMAGE_SIZE_BYTES,
    MAX_VIDEO_SIZE_BYTES,
)
from app.database import get_settings, update_settings
from app.models.detector import TORCH_AVAILABLE, detection_engine
from app.models.schemas import SettingsPayload

router = APIRouter(prefix="/api", tags=["System"])


@router.get("/health")
def health_check():
    """Return service status, security limits, and active detection engine capabilities."""
    return {
        "status": "ok",
        "app_name": APP_NAME,
        "tagline": APP_TAGLINE,
        "version": APP_VERSION,
        "torch_available": TORCH_AVAILABLE,
        "model_info": detection_engine.get_model_info(),
        "limits": {
            "max_image_size_mb": round(MAX_IMAGE_SIZE_BYTES / (1024 * 1024), 1),
            "max_video_size_mb": round(MAX_VIDEO_SIZE_BYTES / (1024 * 1024), 1),
        },
    }


@router.get("/settings")
def read_settings():
    """Return persisted platform settings."""
    return get_settings()


@router.put("/settings")
def save_settings(payload: SettingsPayload):
    """Validate and update persisted platform settings."""
    if payload.inconclusive_threshold >= payload.suspicious_threshold:
        raise HTTPException(
            status_code=400,
            detail="Inconclusive threshold must be strictly lower than suspicious threshold.",
        )
    return update_settings(payload.model_dump())
