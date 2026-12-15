"""Image analysis service orchestrating preprocessing, detection, and metadata packaging."""

import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

from app.database import get_settings
from app.models.detector import detection_engine
from app.services.preprocessing import load_preprocessed_image


def generate_analysis_id() -> str:
    """Create a unique, human-readable analysis identifier."""
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    suffix = uuid.uuid4().hex[:6].upper()
    return f"DS-{stamp}-{suffix}"


def analyze_image_file(
    file_path: Path,
    original_filename: str,
    mime_type: str,
    file_size_bytes: int,
    is_demo: bool = False,
) -> Dict[str, Any]:
    """Run the complete image verification pipeline and return an AnalysisResult dict."""
    started = time.perf_counter()
    settings = get_settings()

    rgb_array, image_metadata, preview_b64 = load_preprocessed_image(file_path)
    pred = detection_engine.analyze_rgb_array(
        rgb_image=rgb_array,
        has_exif=image_metadata["has_exif"],
        inconclusive_threshold=float(settings.get("inconclusive_threshold", 0.42)),
        suspicious_threshold=float(settings.get("suspicious_threshold", 0.62)),
        include_heatmap=True,
    )

    elapsed_ms = round((time.perf_counter() - started) * 1000.0, 1)
    model_info = detection_engine.get_model_info()

    limitations = (
        "This analysis uses a deterministic baseline forensic signal pipeline (ELA residual, 2D FFT spectrum, "
        "local Laplacian noise variance, and chroma-luma coupling) rather than trained deepfake neural weights. "
        "JPEG recompression, social media resizing, filters, or heavy post-processing can elevate anomaly scores on "
        "authentic photographs. Do not treat heuristic scores as definitive forensic proof."
        if not pred.is_pretrained
        else (
            "Automated neural detection is probabilistic and can be affected by heavy compression, low resolution, "
            "or generative techniques absent from the model's training distribution."
        )
    )

    return {
        "id": generate_analysis_id(),
        "filename": original_filename,
        "media_type": "image",
        "file_size_bytes": file_size_bytes,
        "mime_type": mime_type,
        "prediction": pred.prediction,
        "confidence_score": pred.confidence_score,
        "anomaly_score": pred.anomaly_score,
        "processing_time_ms": elapsed_ms,
        "analysis_mode": "demo_sample" if is_demo else pred.analysis_mode,
        "is_demo": is_demo,
        "explanation": pred.explanation,
        "limitations": limitations,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "model_info": model_info,
        "signal_metrics": pred.signal_metrics,
        "suspicious_indicators": pred.suspicious_indicators,
        "localization_available": pred.localization_available,
        "localization_type": pred.localization_type,
        "ela_heatmap_base64": pred.ela_heatmap_base64,
        "forensic_regions": pred.forensic_regions,
        "preview_base64": preview_b64,
        "image_metadata": image_metadata,
        "video_metadata": None,
        "frame_results": [],
    }
