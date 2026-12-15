"""Application configuration and security constants for DeepShield AI."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
TEMP_UPLOAD_DIR = BASE_DIR / "temp_uploads"
DEMO_ASSETS_DIR = BASE_DIR / "demo_assets"
WEIGHTS_DIR = BASE_DIR / "weights"

DATA_DIR.mkdir(parents=True, exist_ok=True)
TEMP_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
DEMO_ASSETS_DIR.mkdir(parents=True, exist_ok=True)
WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = Path(os.getenv("DEEPSHIELD_DB_PATH", str(DATA_DIR / "deepshield.db")))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

MODEL_WEIGHTS_PATH = Path(
    os.getenv("DEEPSHIELD_MODEL_PATH", str(WEIGHTS_DIR / "deepfake_detector.pt"))
)

_default_static = BASE_DIR / "static"
_local_vite_dist = BASE_DIR.parent / "frontend" / "dist"
FRONTEND_DIST_DIR = Path(
    os.getenv(
        "DEEPSHIELD_FRONTEND_DIST",
        str(_default_static if _default_static.exists() else _local_vite_dist),
    )
)

# File security constraints
MAX_IMAGE_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB
MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024  # 100 MB

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi"}

ALLOWED_IMAGE_MIMES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}
ALLOWED_VIDEO_MIMES = {
    "video/mp4",
    "video/quicktime",
    "video/x-msvideo",
    "video/avi",
    "application/octet-stream",  # Some browsers send generic octet-stream for .mov/.avi
}

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "DEEPSHIELD_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
    ).split(",")
    if origin.strip()
]
_render_url = os.getenv("RENDER_EXTERNAL_URL", "").strip()
if _render_url and _render_url not in CORS_ORIGINS:
    CORS_ORIGINS.append(_render_url)

APP_NAME = "DeepShield AI"
APP_TAGLINE = "Detect Deception. Protect Digital Trust."
APP_VERSION = "1.0.0"
