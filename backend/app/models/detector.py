"""Modular Deepfake Detection Engine supporting pretrained PyTorch models and a transparent baseline forensic pipeline."""

from __future__ import annotations

import base64
import io
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image

from app.config import MODEL_WEIGHTS_PATH

try:
    import torch

    TORCH_AVAILABLE = True
except ImportError:
    torch = None  # type: ignore[assignment]
    TORCH_AVAILABLE = False


@dataclass
class EnginePrediction:
    prediction: str
    confidence_score: float
    anomaly_score: float
    analysis_mode: str
    is_pretrained: bool
    explanation: str
    suspicious_indicators: List[str]
    signal_metrics: List[Dict[str, Any]]
    ela_heatmap_base64: Optional[str]
    forensic_regions: List[Dict[str, Any]]
    localization_available: bool
    localization_type: Optional[str]


class DeepfakeDetectionEngine:
    """
    Modular AI & Forensic Detection Engine.

    Integration guide for pretrained weights:
    1. Export a binary deepfake classifier (e.g., XceptionNet, EfficientNet-B4, or ViT)
       to TorchScript (`torch.jit.save`) expecting input tensor shape `(1, 3, 224, 224)`
       normalized with ImageNet mean/std and outputting either a single logit or
       2-class logits `[authentic_logit, fake_logit]`.
    2. Place the `.pt` file at `backend/weights/deepfake_detector.pt` or set
       `DEEPSHIELD_MODEL_PATH`.
    3. Restart the backend. The engine will automatically switch from
       `baseline_prototype` to `pretrained_model`.
    """

    def __init__(self, weights_path: Path = MODEL_WEIGHTS_PATH) -> None:
        self.weights_path = weights_path
        self.torch_model = None
        self.is_pretrained = False
        self._load_pretrained_if_available()

    def _load_pretrained_if_available(self) -> None:
        if not TORCH_AVAILABLE or not self.weights_path.exists():
            return
        try:
            model = torch.jit.load(str(self.weights_path), map_location="cpu")
            model.eval()
            self.torch_model = model
            self.is_pretrained = True
        except Exception:
            self.torch_model = None
            self.is_pretrained = False

    def get_model_info(self) -> Dict[str, Any]:
        if self.is_pretrained:
            return {
                "name": "DeepShield Pretrained TorchScript Detector",
                "version": "1.0.0",
                "is_pretrained": True,
                "backend_framework": f"PyTorch {torch.__version__}" if TORCH_AVAILABLE else "PyTorch",
                "localization_supported": False,
                "localization_note": (
                    "Pretrained TorchScript model provides classification scores. "
                    "An Error Level Analysis (ELA) signal map is provided separately as a "
                    "forensic aid and is not neural Grad-CAM localization."
                ),
                "disclaimer": (
                    "Automated deepfake detection models are probabilistic and can produce false "
                    "positives or false negatives depending on compression, resolution, and unseen generators."
                ),
            }

        fw = f"OpenCV + NumPy + PyTorch {torch.__version__}" if TORCH_AVAILABLE else "OpenCV + NumPy"
        return {
            "name": "DeepShield Baseline Forensic Signal Pipeline",
            "version": "1.0.0-prototype",
            "is_pretrained": False,
            "backend_framework": fw,
            "localization_supported": False,
            "localization_note": (
                "No pretrained deepfake localization model (e.g., Grad-CAM) is loaded. "
                "Any highlighted heatmap or grid blocks represent deterministic Error Level "
                "Analysis (ELA) & local noise residuals—not verified neural AI localization."
            ),
            "disclaimer": (
                "PROTOTYPE BASELINE PIPELINE: No pretrained deepfake weights are loaded at "
                f"'{self.weights_path.name}'. Results reflect heuristic signal metrics (ELA residual, "
                "FFT frequency ratio, local noise variance) and must NOT be interpreted as "
                "scientifically validated AI accuracy."
            ),
        }

    def analyze_rgb_array(
        self,
        rgb_image: np.ndarray,
        has_exif: bool = False,
        inconclusive_threshold: float = 0.42,
        suspicious_threshold: float = 0.62,
        include_heatmap: bool = True,
    ) -> EnginePrediction:
        """Analyze an RGB uint8 numpy image array and return structured predictions."""
        ela_score, ela_z_max, ela_map_rgb, ela_grid = self._compute_ela_metrics(rgb_image)
        fft_score, fft_hf_ratio = self._compute_fft_metrics(rgb_image)
        noise_score, noise_cv, lap_grid = self._compute_local_noise_metrics(rgb_image)
        chroma_score, chroma_corr = self._compute_chroma_correlation(rgb_image)

        signal_metrics = [
            {
                "name": "ELA Compression Residual",
                "value": round(ela_score * 100, 1),
                "unit": "%",
                "status": self._metric_status(ela_score),
                "description": (
                    f"Recompression residual intensity across 8x8 blocks (peak block z-score: {ela_z_max:.2f})."
                ),
            },
            {
                "name": "FFT High-Frequency Ratio",
                "value": round(fft_hf_ratio * 100, 1),
                "unit": "%",
                "status": self._metric_status(fft_score),
                "description": "Ratio of outer high-frequency spectral energy relative to mid-band structure.",
            },
            {
                "name": "Local Noise Inconsistency",
                "value": round(noise_cv, 3),
                "unit": "CV",
                "status": self._metric_status(noise_score),
                "description": "Spatial coefficient of variation in high-pass Laplacian noise across image regions.",
            },
            {
                "name": "Chroma-Luma Gradient Coupling",
                "value": round(chroma_corr, 3),
                "unit": "r",
                "status": self._metric_status(chroma_score),
                "description": "Cross-channel edge correlation between luminance (Y) and chrominance (Cr/Cb).",
            },
        ]

        ela_heatmap_b64 = self._encode_heatmap_base64(ela_map_rgb) if include_heatmap else None
        forensic_regions = self._extract_forensic_grid_regions(ela_grid, lap_grid)

        if self.is_pretrained and self.torch_model is not None:
            anomaly_score = self._run_torch_inference(rgb_image)
            analysis_mode = "pretrained_model"
            is_pretrained = True
        else:
            # Deterministic weighted fusion of normalized forensic signal indicators
            anomaly_score = float(
                np.clip(
                    0.34 * ela_score
                    + 0.26 * fft_score
                    + 0.25 * noise_score
                    + 0.15 * chroma_score,
                    0.02,
                    0.98,
                )
            )
            analysis_mode = "baseline_prototype"
            is_pretrained = False

        prediction, confidence = self._classify_score(
            anomaly_score=anomaly_score,
            inconclusive_threshold=inconclusive_threshold,
            suspicious_threshold=suspicious_threshold,
            is_pretrained=is_pretrained,
        )

        indicators = self._build_indicators(
            ela_score=ela_score,
            ela_z_max=ela_z_max,
            fft_score=fft_score,
            noise_score=noise_score,
            chroma_score=chroma_score,
            has_exif=has_exif,
            forensic_regions_count=len(forensic_regions),
        )

        explanation = self._build_explanation(
            prediction=prediction,
            anomaly_score=anomaly_score,
            is_pretrained=is_pretrained,
            indicators=indicators,
            has_exif=has_exif,
        )

        return EnginePrediction(
            prediction=prediction,
            confidence_score=round(confidence, 1),
            anomaly_score=round(anomaly_score, 4),
            analysis_mode=analysis_mode,
            is_pretrained=is_pretrained,
            explanation=explanation,
            suspicious_indicators=indicators,
            signal_metrics=signal_metrics,
            ela_heatmap_base64=ela_heatmap_b64,
            forensic_regions=forensic_regions,
            localization_available=False,
            localization_type="forensic_ela_residual" if ela_heatmap_b64 else None,
        )

    def _run_torch_inference(self, rgb_image: np.ndarray) -> float:
        """Run pretrained PyTorch TorchScript inference on normalized 224x224 tensor."""
        resized = cv2.resize(rgb_image, (224, 224), interpolation=cv2.INTER_AREA)
        arr = resized.astype(np.float32) / 255.0
        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
        arr = (arr - mean) / std
        tensor = torch.from_numpy(arr.transpose(2, 0, 1)).unsqueeze(0)
        with torch.no_grad():
            output = self.torch_model(tensor)
            if isinstance(output, (tuple, list)):
                output = output[0]
            output = output.squeeze()
            if output.ndim == 0:
                prob_fake = float(torch.sigmoid(output).item())
            elif output.numel() >= 2:
                probs = torch.softmax(output[:2], dim=0)
                prob_fake = float(probs[1].item())
            else:
                prob_fake = float(torch.sigmoid(output[0]).item())
        return float(np.clip(prob_fake, 0.01, 0.99))

    @staticmethod
    def _compute_ela_metrics(rgb_image: np.ndarray) -> Tuple[float, float, np.ndarray, np.ndarray]:
        """Compute Error Level Analysis (ELA) residual via in-memory JPEG recompression."""
        pil_img = Image.fromarray(rgb_image)
        buf = io.BytesIO()
        pil_img.save(buf, format="JPEG", quality=90)
        buf.seek(0)
        recompressed = np.array(Image.open(buf).convert("RGB"), dtype=np.int16)

        diff = np.abs(rgb_image.astype(np.int16) - recompressed).astype(np.float32)
        gray_diff = np.mean(diff, axis=2)

        # 8x8 spatial block means to measure localized compression variance
        h, w = gray_diff.shape
        bh, bw = max(h // 8, 1), max(w // 8, 1)
        grid = np.zeros((8, 8), dtype=np.float32)
        for r in range(8):
            for c in range(8):
                patch = gray_diff[r * bh : (r + 1) * bh if r < 7 else h, c * bw : (c + 1) * bw if c < 7 else w]
                grid[r, c] = float(np.mean(patch)) if patch.size else 0.0

        grid_mean = float(np.mean(grid))
        grid_std = float(np.std(grid)) + 1e-5
        z_grid = (grid - grid_mean) / grid_std
        z_max = float(np.max(z_grid))

        # Normalize ELA anomaly indicator conservatively into [0, 1]
        mean_term = np.clip(grid_mean / 18.0, 0.0, 1.0)
        spike_term = np.clip((z_max - 1.5) / 3.0, 0.0, 1.0)
        ela_score = float(np.clip(0.55 * mean_term + 0.45 * spike_term, 0.0, 1.0))

        # Render false-color heatmap for visualization
        scaled = np.clip(gray_diff * 12.0, 0, 255).astype(np.uint8)
        heatmap_bgr = cv2.applyColorMap(scaled, cv2.COLORMAP_INFERNO)
        heatmap_rgb = cv2.cvtColor(heatmap_bgr, cv2.COLOR_BGR2RGB)
        return ela_score, z_max, heatmap_rgb, z_grid

    @staticmethod
    def _compute_fft_metrics(rgb_image: np.ndarray) -> Tuple[float, float]:
        """Analyze 2D FFT radial spectrum for unusual high-frequency energy distributions."""
        gray = cv2.cvtColor(rgb_image, cv2.COLOR_RGB2GRAY).astype(np.float32)
        resized = cv2.resize(gray, (256, 256), interpolation=cv2.INTER_AREA)

        f = np.fft.fft2(resized)
        fshift = np.fft.fftshift(f)
        magnitude = np.log1p(np.abs(fshift))

        cy, cx = 128, 128
        y, x = np.ogrid[:256, :256]
        dist = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)

        mid_mask = (dist >= 16) & (dist < 64)
        high_mask = dist >= 64

        mid_energy = float(np.mean(magnitude[mid_mask])) + 1e-5
        high_energy = float(np.mean(magnitude[high_mask]))
        hf_ratio = high_energy / mid_energy

        # Natural photos usually decay smoothly (hf_ratio ~ 0.45 - 0.72);
        # both over-smoothed synthetic images and ringing artifacts deviate.
        deviation = abs(hf_ratio - 0.58) / 0.35
        fft_score = float(np.clip(deviation, 0.0, 1.0))
        return fft_score, float(np.clip(hf_ratio, 0.0, 1.5))

    @staticmethod
    def _compute_local_noise_metrics(rgb_image: np.ndarray) -> Tuple[float, float, np.ndarray]:
        """Measure spatial consistency of local high-pass Laplacian noise across an 8x8 grid."""
        gray = cv2.cvtColor(rgb_image, cv2.COLOR_RGB2GRAY).astype(np.float32)
        lap = np.abs(cv2.Laplacian(gray, cv2.CV_32F, ksize=3))

        h, w = lap.shape
        bh, bw = max(h // 8, 1), max(w // 8, 1)
        grid = np.zeros((8, 8), dtype=np.float32)
        for r in range(8):
            for c in range(8):
                patch = lap[r * bh : (r + 1) * bh if r < 7 else h, c * bw : (c + 1) * bw if c < 7 else w]
                grid[r, c] = float(np.std(patch)) if patch.size else 0.0

        mean_val = float(np.mean(grid)) + 1e-5
        std_val = float(np.std(grid))
        cv = std_val / mean_val
        z_grid = (grid - mean_val) / (std_val + 1e-5)

        noise_score = float(np.clip((cv - 0.35) / 1.1, 0.0, 1.0))
        return noise_score, cv, z_grid

    @staticmethod
    def _compute_chroma_correlation(rgb_image: np.ndarray) -> Tuple[float, float]:
        """Measure gradient coupling between luminance and chrominance channels."""
        ycrcb = cv2.cvtColor(rgb_image, cv2.COLOR_RGB2YCrCb).astype(np.float32)
        y_grad = cv2.Sobel(ycrcb[:, :, 0], cv2.CV_32F, 1, 1, ksize=3).ravel()
        cr_grad = cv2.Sobel(ycrcb[:, :, 1], cv2.CV_32F, 1, 1, ksize=3).ravel()

        if np.std(y_grad) < 1e-5 or np.std(cr_grad) < 1e-5:
            return 0.35, 0.0

        corr = float(np.abs(np.corrcoef(y_grad, cr_grad)[0, 1]))
        if np.isnan(corr):
            corr = 0.0
        # Extremely low chroma-luma edge coupling can occur in synthetic blending
        chroma_score = float(np.clip((0.28 - corr) / 0.28, 0.0, 1.0))
        return chroma_score, corr

    @staticmethod
    def _extract_forensic_grid_regions(
        ela_z_grid: np.ndarray,
        lap_z_grid: np.ndarray,
    ) -> List[Dict[str, Any]]:
        """
        Return bounding boxes ONLY for 8x8 blocks with statistically elevated
        forensic signal residuals (z-score > 2.1). Never returns random regions.
        """
        regions: List[Dict[str, Any]] = []
        cell_pct = 12.5
        for r in range(8):
            for c in range(8):
                ela_z = float(ela_z_grid[r, c])
                lap_z = float(lap_z_grid[r, c])
                peak_z = max(ela_z, lap_z)
                if peak_z >= 2.1:
                    metric = "ELA Residual" if ela_z >= lap_z else "Noise Variance"
                    regions.append(
                        {
                            "x_pct": round(c * cell_pct, 2),
                            "y_pct": round(r * cell_pct, 2),
                            "w_pct": cell_pct,
                            "h_pct": cell_pct,
                            "z_score": round(peak_z, 2),
                            "metric": metric,
                            "note": f"Signal-level {metric} deviation (z={peak_z:.2f}); not neural AI localization.",
                        }
                    )
        regions.sort(key=lambda item: item["z_score"], reverse=True)
        return regions[:6]

    @staticmethod
    def _encode_heatmap_base64(rgb_heatmap: np.ndarray) -> str:
        """Encode ELA residual heatmap to a compact base64 PNG data URI."""
        h, w = rgb_heatmap.shape[:2]
        max_dim = 512
        if max(h, w) > max_dim:
            scale = max_dim / max(h, w)
            rgb_heatmap = cv2.resize(
                rgb_heatmap,
                (max(1, int(w * scale)), max(1, int(h * scale))),
                interpolation=cv2.INTER_AREA,
            )
        pil_img = Image.fromarray(rgb_heatmap)
        buf = io.BytesIO()
        pil_img.save(buf, format="PNG", optimize=True)
        encoded = base64.b64encode(buf.getvalue()).decode("ascii")
        return f"data:image/png;base64,{encoded}"

    @staticmethod
    def _metric_status(score: float) -> str:
        if score >= 0.65:
            return "anomalous"
        if score >= 0.40:
            return "elevated"
        return "normal"

    @staticmethod
    def _classify_score(
        anomaly_score: float,
        inconclusive_threshold: float,
        suspicious_threshold: float,
        is_pretrained: bool,
    ) -> Tuple[str, float]:
        """Map anomaly score into prediction label and deterministic confidence score."""
        if anomaly_score >= suspicious_threshold:
            prediction = "Potentially Fake"
            distance = (anomaly_score - suspicious_threshold) / max(1.0 - suspicious_threshold, 0.05)
            base_conf = 58.0 + distance * 32.0
        elif anomaly_score >= inconclusive_threshold:
            prediction = "Inconclusive"
            mid = (inconclusive_threshold + suspicious_threshold) / 2.0
            distance = 1.0 - abs(anomaly_score - mid) / max((suspicious_threshold - inconclusive_threshold) / 2.0, 0.05)
            base_conf = 42.0 + distance * 16.0
        else:
            prediction = "Likely Authentic"
            distance = (inconclusive_threshold - anomaly_score) / max(inconclusive_threshold, 0.05)
            base_conf = 58.0 + distance * 32.0

        # Cap prototype baseline confidence to avoid overstating heuristic certainty
        max_cap = 96.0 if is_pretrained else 84.0
        return prediction, float(np.clip(base_conf, 35.0, max_cap))

    @staticmethod
    def _build_indicators(
        ela_score: float,
        ela_z_max: float,
        fft_score: float,
        noise_score: float,
        chroma_score: float,
        has_exif: bool,
        forensic_regions_count: int,
    ) -> List[str]:
        indicators: List[str] = []
        if ela_score >= 0.55 or ela_z_max >= 2.2:
            indicators.append(
                f"Localized Error Level Analysis (ELA) compression discrepancy detected (peak z={ela_z_max:.2f})."
            )
        if fft_score >= 0.55:
            indicators.append(
                "2D frequency spectrum exhibits atypical high-to-mid frequency energy distribution."
            )
        if noise_score >= 0.55:
            indicators.append(
                "Elevated spatial variance in high-pass Laplacian noise across image blocks."
            )
        if chroma_score >= 0.55:
            indicators.append(
                "Weakened luminance-to-chrominance edge coupling across color channels."
            )
        if forensic_regions_count > 0:
            indicators.append(
                f"{forensic_regions_count} grid block(s) showed elevated signal-level ELA/noise residuals (>2.1 sigma)."
            )
        if not has_exif:
            indicators.append(
                "Camera EXIF metadata is absent (informational only; social platforms commonly strip EXIF)."
            )
        if not indicators:
            indicators.append(
                "No strong signal-level anomalies observed across ELA, FFT, or local noise distributions."
            )
        return indicators

    @staticmethod
    def _build_explanation(
        prediction: str,
        anomaly_score: float,
        is_pretrained: bool,
        indicators: List[str],
        has_exif: bool,
    ) -> str:
        prefix = (
            "Pretrained TorchScript model inference"
            if is_pretrained
            else "Baseline forensic signal pipeline (non-pretrained prototype)"
        )
        exif_note = "Camera EXIF metadata is intact." if has_exif else "No camera EXIF metadata was found."
        return (
            f"{prefix} produced an aggregate anomaly score of {anomaly_score:.2f} "
            f"({prediction}). Key observation: {indicators[0]} {exif_note}"
        )


detection_engine = DeepfakeDetectionEngine()
