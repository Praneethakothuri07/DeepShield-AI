"""Sample Demo Mode generator and pre-labeled hackathon demonstration records."""

from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw

from app.config import DEMO_ASSETS_DIR
from app.database import save_analysis
from app.services.image_analyzer import analyze_image_file, generate_analysis_id
from app.services.video_analyzer import analyze_video_file

DEMO_IMAGE_PATH = DEMO_ASSETS_DIR / "demo_sample_media.png"
DEMO_VIDEO_PATH = DEMO_ASSETS_DIR / "demo_sample_video.mp4"
DEMO_VIDEO_FALLBACK_AVI = DEMO_ASSETS_DIR / "demo_sample_video.avi"


def ensure_demo_assets() -> Tuple[Path, Path]:
    """Generate deterministic synthetic demo image and video files if missing."""
    if not DEMO_IMAGE_PATH.exists():
        _create_demo_image(DEMO_IMAGE_PATH)

    video_path = _get_existing_video_path()
    if video_path is None:
        video_path = _create_demo_video()

    return DEMO_IMAGE_PATH, video_path


def _get_existing_video_path() -> Path | None:
    if DEMO_VIDEO_PATH.exists() and DEMO_VIDEO_PATH.stat().st_size > 1000:
        return DEMO_VIDEO_PATH
    if DEMO_VIDEO_FALLBACK_AVI.exists() and DEMO_VIDEO_FALLBACK_AVI.stat().st_size > 1000:
        return DEMO_VIDEO_FALLBACK_AVI
    return None


def _create_demo_image(output_path: Path) -> None:
    """Create a synthetic demo portrait card with a deliberate compression splice for ELA testing."""
    w, h = 640, 480
    x = np.linspace(0, 1, w, dtype=np.float32)
    y = np.linspace(0, 1, h, dtype=np.float32)
    xv, yv = np.meshgrid(x, y)

    # Smooth natural-looking studio gradient background
    bg = np.zeros((h, w, 3), dtype=np.uint8)
    bg[:, :, 0] = np.clip(18 + 30 * (1 - yv) + 18 * xv, 0, 255).astype(np.uint8)
    bg[:, :, 1] = np.clip(28 + 45 * (1 - yv) + 25 * np.sin(xv * 3.14), 0, 255).astype(np.uint8)
    bg[:, :, 2] = np.clip(48 + 75 * (1 - yv) + 20 * xv, 0, 255).astype(np.uint8)

    img = Image.fromarray(bg, mode="RGB")
    draw = ImageDraw.Draw(img)

    # Stylized silhouette / verification target
    draw.ellipse((220, 95, 420, 295), fill=(205, 175, 155), outline=(90, 200, 235), width=2)
    draw.ellipse((275, 165, 300, 185), fill=(30, 45, 65))
    draw.ellipse((340, 165, 365, 185), fill=(30, 45, 65))
    draw.arc((290, 210, 350, 245), start=15, end=165, fill=(130, 75, 75), width=3)
    draw.rounded_rectangle((190, 305, 450, 455), radius=40, fill=(32, 54, 86), outline=(56, 189, 248), width=2)

    # Add a synthetic sharp-noise patch inside the cheek/jaw area to create a genuine ELA/noise contrast
    arr = np.array(img, dtype=np.uint8)
    rng = np.random.default_rng(42)
    noise_patch = rng.integers(-22, 23, size=(60, 70, 3), dtype=np.int16)
    region = arr[185:245, 325:395].astype(np.int16) + noise_patch
    arr[185:245, 325:395] = np.clip(region, 0, 255).astype(np.uint8)

    Image.fromarray(arr).save(output_path, format="PNG")


def _create_demo_video() -> Path:
    """Create a 4-second synthetic MP4 (or MJPG AVI fallback) clip for frame extraction demo."""
    w, h, fps, num_frames = 480, 320, 12, 48

    # Try mp4v first, fallback to MJPG AVI if encoder unavailable
    attempts = [
        (DEMO_VIDEO_PATH, cv2.VideoWriter_fourcc(*"mp4v")),
        (DEMO_VIDEO_FALLBACK_AVI, cv2.VideoWriter_fourcc(*"MJPG")),
    ]

    for target_path, fourcc in attempts:
        writer = cv2.VideoWriter(str(target_path), fourcc, float(fps), (w, h))
        if not writer.isOpened():
            writer.release()
            continue

        rng = np.random.default_rng(123)
        try:
            for i in range(num_frames):
                frame = np.zeros((h, w, 3), dtype=np.uint8)
                frame[:, :, 0] = 35
                frame[:, :, 1] = 20
                frame[:, :, 2] = 12

                cx = int(140 + 200 * (i / max(num_frames - 1, 1)))
                cy = int(160 + 28 * np.sin(i * 0.25))
                cv2.circle(frame, (cx, cy), 52, (210, 185, 165), -1)
                cv2.circle(frame, (cx - 18, cy - 12), 6, (40, 30, 25), -1)
                cv2.circle(frame, (cx + 18, cy - 12), 6, (40, 30, 25), -1)
                cv2.putText(
                    frame,
                    f"DEEPSHIELD DEMO FRAME {i:02d}",
                    (20, 32),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.55,
                    (240, 200, 70),
                    1,
                    cv2.LINE_AA,
                )

                # Inject a synthetic distortion window in middle frames (frames 18..30)
                if 18 <= i <= 30:
                    patch = rng.integers(0, 255, size=(44, 60, 3), dtype=np.uint8)
                    y0 = max(0, cy - 22)
                    x0 = max(0, cx - 30)
                    y1 = min(h, y0 + 44)
                    x1 = min(w, x0 + 60)
                    frame[y0:y1, x0:x1] = cv2.addWeighted(
                        frame[y0:y1, x0:x1],
                        0.65,
                        patch[: y1 - y0, : x1 - x0],
                        0.35,
                        0,
                    )

                writer.write(frame)
        finally:
            writer.release()

        if target_path.exists() and target_path.stat().st_size > 1000:
            return target_path

    raise RuntimeError("Unable to generate synthetic demo video with available OpenCV codecs.")


def get_demo_catalog() -> Dict[str, Any]:
    """Return metadata for demo assets and pre-generated clearly-labeled demonstration results."""
    img_path, vid_path = ensure_demo_assets()
    return {
        "notice": (
            "DEMO MODE: Sample media and demonstration results are provided strictly for walkthroughs and "
            "presentations. They do not represent real-world deepfake benchmark accuracy."
        ),
        "samples": [
            {
                "sample_type": "image",
                "title": "Synthetic Portrait Splice Sample (PNG)",
                "filename": img_path.name,
                "file_size_bytes": img_path.stat().st_size,
                "asset_url": "/api/demo/assets/image",
                "description": (
                    "Synthetically generated portrait silhouette containing an injected high-frequency noise "
                    "patch to demonstrate real-time ELA residual and local noise analysis."
                ),
            },
            {
                "sample_type": "video",
                "title": "Synthetic Motion Clip with Mid-Clip Perturbation",
                "filename": vid_path.name,
                "file_size_bytes": vid_path.stat().st_size,
                "asset_url": "/api/demo/assets/video",
                "description": (
                    "4-second synthetic clip with a localized pixel perturbation between 1.5s and 2.5s "
                    "to demonstrate OpenCV frame sampling and timeline visualization."
                ),
            },
        ],
    }


def run_demo_analysis(sample_type: str, mode: str = "live") -> Dict[str, Any]:
    """
    Execute either live baseline analysis on the generated demo sample (`mode='live'`)
    or create a clearly-labeled pre-generated demonstration record (`mode='pregenerated'`).
    """
    img_path, vid_path = ensure_demo_assets()

    if sample_type == "image":
        if mode == "pregenerated":
            record = _build_pregenerated_image_demo(img_path)
        else:
            record = analyze_image_file(
                file_path=img_path,
                original_filename=f"[DEMO] {img_path.name}",
                mime_type="image/png",
                file_size_bytes=img_path.stat().st_size,
                is_demo=True,
            )
    elif sample_type == "video":
        if mode == "pregenerated":
            record = _build_pregenerated_video_demo(vid_path)
        else:
            mime = "video/mp4" if vid_path.suffix == ".mp4" else "video/x-msvideo"
            record = analyze_video_file(
                file_path=vid_path,
                original_filename=f"[DEMO] {vid_path.name}",
                mime_type=mime,
                file_size_bytes=vid_path.stat().st_size,
                sample_interval_sec=0.5,
                max_frames=12,
                is_demo=True,
            )
    else:
        raise ValueError("sample_type must be 'image' or 'video'")

    save_analysis(record)
    return record


def _build_pregenerated_image_demo(img_path: Path) -> Dict[str, Any]:
    """Build a clearly labeled pre-generated demo result while still supplying real preview imagery."""
    live_base = analyze_image_file(
        file_path=img_path,
        original_filename=f"[DEMO PRE-GENERATED] {img_path.name}",
        mime_type="image/png",
        file_size_bytes=img_path.stat().st_size,
        is_demo=True,
    )
    live_base["id"] = generate_analysis_id()
    live_base["analysis_mode"] = "demo_sample"
    live_base["is_demo"] = True
    live_base["prediction"] = "Potentially Fake"
    live_base["confidence_score"] = 76.5
    live_base["anomaly_score"] = 0.685
    live_base["explanation"] = (
        "DEMONSTRATION RESULT (Pre-labeled Sample): This sample image contains an intentional synthetic noise "
        "patch used to illustrate how DeepShield AI surfaces ELA compression discrepancies, frequency anomalies, "
        "and forensic reports during presentations."
    )
    live_base["created_at"] = datetime.now(timezone.utc).isoformat()
    return live_base


def _build_pregenerated_video_demo(vid_path: Path) -> Dict[str, Any]:
    """Build a clearly labeled pre-generated video demo result using real extracted demo frames."""
    mime = "video/mp4" if vid_path.suffix == ".mp4" else "video/x-msvideo"
    live_base = analyze_video_file(
        file_path=vid_path,
        original_filename=f"[DEMO PRE-GENERATED] {vid_path.name}",
        mime_type=mime,
        file_size_bytes=vid_path.stat().st_size,
        sample_interval_sec=0.5,
        max_frames=10,
        is_demo=True,
    )
    live_base["id"] = generate_analysis_id()
    live_base["analysis_mode"] = "demo_sample"
    live_base["is_demo"] = True
    live_base["explanation"] = (
        "DEMONSTRATION RESULT (Pre-labeled Video Sample): Displays sampled OpenCV frames across a 4-second "
        "synthetic clip containing an injected distortion interval (1.5s-2.5s) to showcase timeline inspection "
        "and downloadable PDF reporting."
    )
    live_base["created_at"] = datetime.now(timezone.utc).isoformat()
    return live_base
