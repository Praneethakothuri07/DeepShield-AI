"""Video frame extraction and prototype temporal/frame-by-frame analysis service."""

import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

import cv2
import numpy as np

from app.database import get_settings
from app.models.detector import detection_engine
from app.services.image_analyzer import generate_analysis_id
from app.services.preprocessing import encode_frame_thumbnail


def analyze_video_file(
    file_path: Path,
    original_filename: str,
    mime_type: str,
    file_size_bytes: int,
    sample_interval_sec: float | None = None,
    max_frames: int | None = None,
    is_demo: bool = False,
) -> Dict[str, Any]:
    """
    Extract frames from a video at configurable intervals using OpenCV, analyze
    each sampled frame, evaluate basic temporal consistency, and return a clearly
    labeled prototype video assessment.
    """
    started = time.perf_counter()
    settings = get_settings()

    interval = float(sample_interval_sec or settings.get("default_sample_interval_sec", 1.0))
    interval = max(0.25, min(interval, 10.0))
    frame_cap = int(max_frames or settings.get("default_max_frames", 15))
    frame_cap = max(3, min(frame_cap, 30))

    inconclusive_thr = float(settings.get("inconclusive_threshold", 0.42))
    suspicious_thr = float(settings.get("suspicious_threshold", 0.62))

    cap = cv2.VideoCapture(str(file_path))
    if not cap.isOpened():
        raise ValueError("Failed to open video stream for frame extraction.")

    try:
        fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
        if fps <= 0.0 or np.isnan(fps):
            fps = 24.0

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)

        step_frames = max(1, int(round(fps * interval)))
        sampled_results: List[Dict[str, Any]] = []
        sampled_grays: List[np.ndarray] = []

        if total_frames > 0:
            candidate_indices = list(range(0, total_frames, step_frames))[:frame_cap]
            if not candidate_indices:
                candidate_indices = [0]

            for idx in candidate_indices:
                cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
                ok, bgr_frame = cap.read()
                if not ok or bgr_frame is None:
                    continue
                _process_sampled_frame(
                    bgr_frame=bgr_frame,
                    frame_idx=idx,
                    fps=fps,
                    inconclusive_thr=inconclusive_thr,
                    suspicious_thr=suspicious_thr,
                    sampled_results=sampled_results,
                    sampled_grays=sampled_grays,
                )
        else:
            # Fallback sequential scan when container lacks frame count metadata
            idx = 0
            while len(sampled_results) < frame_cap:
                ok, bgr_frame = cap.read()
                if not ok or bgr_frame is None:
                    break
                if idx % step_frames == 0:
                    _process_sampled_frame(
                        bgr_frame=bgr_frame,
                        frame_idx=idx,
                        fps=fps,
                        inconclusive_thr=inconclusive_thr,
                        suspicious_thr=suspicious_thr,
                        sampled_results=sampled_results,
                        sampled_grays=sampled_grays,
                    )
                idx += 1
            total_frames = idx
    finally:
        cap.release()

    if not sampled_results:
        raise ValueError("No decodable frames could be extracted from the uploaded video.")

    duration_sec = round(total_frames / fps, 2) if fps > 0 else 0.0

    # Measure basic temporal luminance/edge stability across consecutive sampled frames
    temporal_consistency = _compute_temporal_consistency(sampled_grays)

    frame_scores = [item["anomaly_score"] for item in sampled_results]
    mean_anomaly = float(np.mean(frame_scores))
    peak_anomaly = float(np.max(frame_scores))
    flagged_frames = sum(1 for item in sampled_results if item["prediction"] == "Potentially Fake")

    overall_anomaly = float(np.clip(0.7 * mean_anomaly + 0.3 * peak_anomaly, 0.02, 0.98))
    overall_pred, overall_conf = detection_engine._classify_score(
        anomaly_score=overall_anomaly,
        inconclusive_threshold=inconclusive_thr,
        suspicious_threshold=suspicious_thr,
        is_pretrained=detection_engine.is_pretrained,
    )
    # Prototype video analyses cap confidence conservatively
    overall_conf = round(min(overall_conf, 78.0 if not detection_engine.is_pretrained else 92.0), 1)

    elapsed_ms = round((time.perf_counter() - started) * 1000.0, 1)
    model_info = detection_engine.get_model_info()
    model_info["name"] = (
        f"{model_info['name']} (Frame-Sampled Video Prototype)"
        if not detection_engine.is_pretrained
        else f"{model_info['name']} (Frame-Sampled)"
    )

    signal_metrics = [
        {
            "name": "Mean Frame Anomaly Score",
            "value": round(mean_anomaly * 100, 1),
            "unit": "%",
            "status": detection_engine._metric_status(mean_anomaly),
            "description": f"Average forensic anomaly score across {len(sampled_results)} sampled frames.",
        },
        {
            "name": "Peak Frame Anomaly Score",
            "value": round(peak_anomaly * 100, 1),
            "unit": "%",
            "status": detection_engine._metric_status(peak_anomaly),
            "description": "Highest single-frame anomaly score observed along the sampled timeline.",
        },
        {
            "name": "Temporal Luminance Stability",
            "value": round(temporal_consistency * 100, 1),
            "unit": "%",
            "status": "normal" if temporal_consistency >= 0.65 else "elevated",
            "description": "Structural consistency across consecutive sampled frames (scene cuts lower this naturally).",
        },
        {
            "name": "Flagged Frames Ratio",
            "value": round((flagged_frames / len(sampled_results)) * 100, 1),
            "unit": "%",
            "status": "anomalous" if flagged_frames >= max(2, len(sampled_results) // 3) else "normal",
            "description": f"{flagged_frames} of {len(sampled_results)} sampled frames crossed the suspicious threshold.",
        },
    ]

    indicators = [
        f"Analyzed {len(sampled_results)} sampled frames at {interval:.2f}s intervals (duration: {duration_sec:.2f}s).",
        f"{flagged_frames} frame(s) were flagged as Potentially Fake; peak anomaly score was {peak_anomaly:.2f}.",
        f"Temporal frame-to-frame stability index measured {temporal_consistency * 100:.1f}%.",
    ]

    explanation = (
        f"PROTOTYPE VIDEO ASSESSMENT ({overall_pred}): Sampled {len(sampled_results)} frames from "
        f"'{original_filename}' every {interval:.2f}s. Mean frame anomaly score is {mean_anomaly:.2f} "
        f"(peak {peak_anomaly:.2f}). Because no trained temporal/spatio-temporal video deepfake model is active, "
        f"this reflects frame-by-frame baseline signal analysis only."
    )

    limitations = (
        "PROTOTYPE VIDEO LIMITATION: This workflow samples frames using OpenCV and applies frame-level "
        "forensic signal metrics without a trained temporal deepfake detector (such as 3D-CNN, lip-sync audio-visual "
        "verification, or rPPG biological pulse analysis). Video codec compression (H.264/MPEG) strongly influences "
        "recompression residuals. Treat output strictly as a prototype indicator."
    )

    return {
        "id": generate_analysis_id(),
        "filename": original_filename,
        "media_type": "video",
        "file_size_bytes": file_size_bytes,
        "mime_type": mime_type,
        "prediction": overall_pred,
        "confidence_score": overall_conf,
        "anomaly_score": round(overall_anomaly, 4),
        "processing_time_ms": elapsed_ms,
        "analysis_mode": "demo_sample" if is_demo else ("pretrained_model" if detection_engine.is_pretrained else "baseline_prototype"),
        "is_demo": is_demo,
        "explanation": explanation,
        "limitations": limitations,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "model_info": model_info,
        "signal_metrics": signal_metrics,
        "suspicious_indicators": indicators,
        "localization_available": False,
        "localization_type": None,
        "ela_heatmap_base64": None,
        "forensic_regions": [],
        "preview_base64": sampled_results[0]["thumbnail_base64"],
        "image_metadata": None,
        "video_metadata": {
            "duration_sec": duration_sec,
            "fps": round(fps, 2),
            "total_frames": total_frames,
            "sampled_frames_count": len(sampled_results),
            "sample_interval_sec": interval,
            "resolution": f"{width}x{height}",
            "temporal_consistency_score": round(temporal_consistency, 3),
        },
        "frame_results": sampled_results,
    }


def _process_sampled_frame(
    bgr_frame: np.ndarray,
    frame_idx: int,
    fps: float,
    inconclusive_thr: float,
    suspicious_thr: float,
    sampled_results: List[Dict[str, Any]],
    sampled_grays: List[np.ndarray],
) -> None:
    rgb_frame = cv2.cvtColor(bgr_frame, cv2.COLOR_BGR2RGB)
    h, w = rgb_frame.shape[:2]
    if max(h, w) > 960:
        scale = 960 / max(h, w)
        rgb_eval = cv2.resize(
            rgb_frame,
            (max(1, int(w * scale)), max(1, int(h * scale))),
            interpolation=cv2.INTER_AREA,
        )
    else:
        rgb_eval = rgb_frame

    pred = detection_engine.analyze_rgb_array(
        rgb_image=rgb_eval,
        has_exif=False,
        inconclusive_threshold=inconclusive_thr,
        suspicious_threshold=suspicious_thr,
        include_heatmap=False,
    )

    thumb_b64 = encode_frame_thumbnail(rgb_eval, max_width=280)
    gray_small = cv2.resize(cv2.cvtColor(rgb_eval, cv2.COLOR_RGB2GRAY), (128, 128)).astype(np.float32)
    sampled_grays.append(gray_small)

    timestamp_sec = round(frame_idx / fps, 2) if fps > 0 else 0.0
    sampled_results.append(
        {
            "frame_index": frame_idx,
            "timestamp_sec": timestamp_sec,
            "prediction": pred.prediction,
            "anomaly_score": pred.anomaly_score,
            "confidence_score": pred.confidence_score,
            "summary": pred.suspicious_indicators[0] if pred.suspicious_indicators else pred.prediction,
            "thumbnail_base64": thumb_b64,
            "metrics": pred.signal_metrics,
        }
    )


def _compute_temporal_consistency(sampled_grays: List[np.ndarray]) -> float:
    """Compute normalized frame-to-frame correlation across consecutive sampled frames."""
    if len(sampled_grays) < 2:
        return 1.0
    corrs: List[float] = []
    for i in range(1, len(sampled_grays)):
        a = sampled_grays[i - 1].ravel()
        b = sampled_grays[i].ravel()
        if np.std(a) < 1e-5 or np.std(b) < 1e-5:
            corrs.append(1.0)
            continue
        r = float(np.corrcoef(a, b)[0, 1])
        if np.isnan(r):
            r = 0.5
        corrs.append(max(0.0, min(1.0, (r + 1.0) / 2.0)))
    return float(np.mean(corrs)) if corrs else 1.0
