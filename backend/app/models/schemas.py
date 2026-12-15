"""Pydantic request and response schemas for DeepShield AI API."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


PredictionLabel = Literal["Likely Authentic", "Potentially Fake", "Inconclusive"]
AnalysisMode = Literal["baseline_prototype", "pretrained_model", "demo_sample"]


class ModelInfo(BaseModel):
    name: str
    version: str
    is_pretrained: bool
    backend_framework: str
    localization_supported: bool
    localization_note: str
    disclaimer: str


class SignalMetric(BaseModel):
    name: str
    value: float
    unit: str = ""
    status: Literal["normal", "elevated", "anomalous"]
    description: str


class ForensicRegion(BaseModel):
    x_pct: float
    y_pct: float
    w_pct: float
    h_pct: float
    z_score: float
    metric: str
    note: str


class FrameAnalysisResult(BaseModel):
    frame_index: int
    timestamp_sec: float
    prediction: PredictionLabel
    anomaly_score: float
    confidence_score: float
    summary: str
    thumbnail_base64: Optional[str] = None
    metrics: List[SignalMetric] = Field(default_factory=list)


class VideoMetadata(BaseModel):
    duration_sec: float
    fps: float
    total_frames: int
    sampled_frames_count: int
    sample_interval_sec: float
    resolution: str
    temporal_consistency_score: float


class ImageMetadata(BaseModel):
    width: int
    height: int
    format: str
    color_mode: str
    has_exif: bool


class AnalysisResult(BaseModel):
    id: str
    filename: str
    media_type: Literal["image", "video"]
    file_size_bytes: int
    mime_type: str
    prediction: PredictionLabel
    confidence_score: float
    anomaly_score: float
    processing_time_ms: float
    analysis_mode: AnalysisMode
    is_demo: bool = False
    explanation: str
    limitations: str
    created_at: str
    model_info: ModelInfo
    signal_metrics: List[SignalMetric] = Field(default_factory=list)
    suspicious_indicators: List[str] = Field(default_factory=list)
    localization_available: bool = False
    localization_type: Optional[str] = None
    ela_heatmap_base64: Optional[str] = None
    forensic_regions: List[ForensicRegion] = Field(default_factory=list)
    preview_base64: Optional[str] = None
    image_metadata: Optional[ImageMetadata] = None
    video_metadata: Optional[VideoMetadata] = None
    frame_results: List[FrameAnalysisResult] = Field(default_factory=list)


class SettingsPayload(BaseModel):
    default_sample_interval_sec: float = Field(1.0, ge=0.25, le=10.0)
    default_max_frames: int = Field(15, ge=3, le=30)
    inconclusive_threshold: float = Field(0.42, ge=0.1, le=0.8)
    suspicious_threshold: float = Field(0.62, ge=0.2, le=0.95)
    auto_cleanup_temp: bool = True
    show_demo_banner: bool = True


class HistoryListResponse(BaseModel):
    items: List[Dict[str, Any]]
    stats: Dict[str, Any]
