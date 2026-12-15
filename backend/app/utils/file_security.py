"""Secure upload validation, sanitization, and temporary file lifecycle helpers."""

import os
import re
import uuid
from pathlib import Path
from typing import Tuple

import cv2
from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from app.config import (
    ALLOWED_IMAGE_EXTENSIONS,
    ALLOWED_IMAGE_MIMES,
    ALLOWED_VIDEO_EXTENSIONS,
    ALLOWED_VIDEO_MIMES,
    MAX_IMAGE_SIZE_BYTES,
    MAX_VIDEO_SIZE_BYTES,
    TEMP_UPLOAD_DIR,
)

SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]")
CHUNK_SIZE = 1024 * 1024  # 1 MB


def sanitize_filename(filename: str | None) -> str:
    """Strip path components and unsafe characters from an uploaded filename."""
    if not filename:
        return "uploaded_media"
    base = os.path.basename(filename).strip()
    cleaned = SAFE_FILENAME_RE.sub("_", base)
    return cleaned[:120] or "uploaded_media"


def _validate_video_magic_bytes(header: bytes, ext: str) -> bool:
    """Check container magic bytes for MP4, MOV, and AVI files."""
    if len(header) < 12:
        return False
    if ext in {".mp4", ".mov"}:
        # ISO Base Media File Format: bytes 4..8 == 'ftyp' or QuickTime atoms ('moov', 'mdat', 'wide', 'free')
        atom = header[4:8]
        return atom in {b"ftyp", b"moov", b"mdat", b"wide", b"free", b"skip"}
    if ext == ".avi":
        return header[:4] == b"RIFF" and header[8:12] == b"AVI "
    return False


async def save_validated_upload(
    upload: UploadFile,
    media_kind: str,
) -> Tuple[Path, str, str, int]:
    """
    Validate extension, MIME type, size limit, and binary signature before saving
    to an isolated temporary directory with a randomized filename.

    Returns: (temp_path, sanitized_original_filename, content_type, byte_size)
    """
    safe_name = sanitize_filename(upload.filename)
    ext = Path(safe_name).suffix.lower()
    content_type = (upload.content_type or "application/octet-stream").lower().strip()

    if media_kind == "image":
        allowed_exts = ALLOWED_IMAGE_EXTENSIONS
        allowed_mimes = ALLOWED_IMAGE_MIMES
        max_bytes = MAX_IMAGE_SIZE_BYTES
    elif media_kind == "video":
        allowed_exts = ALLOWED_VIDEO_EXTENSIONS
        allowed_mimes = ALLOWED_VIDEO_MIMES
        max_bytes = MAX_VIDEO_SIZE_BYTES
    else:
        raise HTTPException(status_code=400, detail="Unsupported media category.")

    if ext not in allowed_exts:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file extension '{ext or 'none'}'. Allowed: {', '.join(sorted(allowed_exts))}.",
        )

    if content_type not in allowed_mimes:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported MIME type '{content_type}'.",
        )

    temp_name = f"{uuid.uuid4().hex}{ext}"
    temp_path = (TEMP_UPLOAD_DIR / temp_name).resolve()

    # Ensure temp_path cannot escape TEMP_UPLOAD_DIR
    if temp_path.parent != TEMP_UPLOAD_DIR.resolve():
        raise HTTPException(status_code=400, detail="Invalid temporary file destination.")

    total_bytes = 0
    try:
        with open(temp_path, "wb") as out_file:
            while True:
                chunk = await upload.read(CHUNK_SIZE)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    max_mb = round(max_bytes / (1024 * 1024), 1)
                    raise HTTPException(
                        status_code=413,
                        detail=f"File exceeds maximum allowed size of {max_mb} MB.",
                    )
                out_file.write(chunk)

        if total_bytes == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        if media_kind == "image":
            try:
                with Image.open(temp_path) as img:
                    img.verify()
            except (UnidentifiedImageError, OSError, ValueError) as exc:
                raise HTTPException(
                    status_code=400,
                    detail="File contents are not a valid or supported image.",
                ) from exc
        else:
            with open(temp_path, "rb") as f:
                header = f.read(16)
            if not _validate_video_magic_bytes(header, ext):
                raise HTTPException(
                    status_code=400,
                    detail="Video container signature does not match MP4/MOV/AVI format.",
                )
            cap = cv2.VideoCapture(str(temp_path))
            try:
                if not cap.isOpened():
                    raise HTTPException(
                        status_code=400,
                        detail="Unable to decode video stream. Ensure file is a valid MP4, MOV, or AVI.",
                    )
                ok, _ = cap.read()
                if not ok:
                    raise HTTPException(
                        status_code=400,
                        detail="Video stream contains no readable frames.",
                    )
            finally:
                cap.release()

        return temp_path, safe_name, content_type, total_bytes
    except Exception:
        cleanup_temp_file(temp_path)
        raise


def cleanup_temp_file(path: Path | None) -> None:
    """Safely remove a temporary uploaded file if it exists."""
    if path is None:
        return
    try:
        if path.exists() and path.is_file():
            path.unlink()
    except OSError:
        pass
