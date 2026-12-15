"""Image and video preprocessing helpers for DeepShield AI."""

import base64
import io
from pathlib import Path
from typing import Any, Dict, Tuple

import cv2
import numpy as np
from PIL import Image, ImageOps


def load_preprocessed_image(image_path: Path, max_dim: int = 1280) -> Tuple[np.ndarray, Dict[str, Any], str]:
    """
    Safely open an image, normalize orientation via EXIF, convert to RGB array,
    extract safe metadata, and build a compact preview data URI.
    """
    with Image.open(image_path) as img:
        orig_format = img.format or image_path.suffix.lstrip(".").upper()
        orig_mode = img.mode
        exif = img.getexif()
        has_exif = bool(exif and len(exif) > 0)

        img_oriented = ImageOps.exif_transpose(img).convert("RGB")
        orig_w, orig_h = img_oriented.size

        # Downscale oversized images for deterministic, responsive analysis
        working = img_oriented.copy()
        if max(orig_w, orig_h) > max_dim:
            working.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

        rgb_array = np.array(working, dtype=np.uint8)

        # Compact preview thumbnail (max 640px)
        preview_img = img_oriented.copy()
        preview_img.thumbnail((640, 640), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        preview_img.save(buf, format="JPEG", quality=85)
        preview_b64 = f"data:image/jpeg;base64,{base64.b64encode(buf.getvalue()).decode('ascii')}"

    metadata = {
        "width": orig_w,
        "height": orig_h,
        "format": orig_format,
        "color_mode": orig_mode,
        "has_exif": has_exif,
    }
    return rgb_array, metadata, preview_b64


def encode_frame_thumbnail(rgb_frame: np.ndarray, max_width: int = 320) -> str:
    """Encode an OpenCV RGB frame into a compact JPEG base64 data URI."""
    h, w = rgb_frame.shape[:2]
    if w > max_width:
        scale = max_width / w
        rgb_frame = cv2.resize(
            rgb_frame,
            (max_width, max(1, int(h * scale))),
            interpolation=cv2.INTER_AREA,
        )
    pil_img = Image.fromarray(rgb_frame)
    buf = io.BytesIO()
    pil_img.save(buf, format="JPEG", quality=78)
    return f"data:image/jpeg;base64,{base64.b64encode(buf.getvalue()).decode('ascii')}"
