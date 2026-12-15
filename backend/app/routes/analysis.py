"""Media upload and deepfake/forensic analysis endpoints."""

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.database import save_analysis
from app.services.image_analyzer import analyze_image_file
from app.services.video_analyzer import analyze_video_file
from app.utils.file_security import cleanup_temp_file, save_validated_upload

router = APIRouter(prefix="/api/analyze", tags=["Analysis"])


@router.post("/image")
async def analyze_image_endpoint(file: UploadFile = File(...)):
    """Validate an uploaded image, run detection, store metadata in SQLite, and clean up temp media."""
    temp_path = None
    try:
        temp_path, safe_name, content_type, byte_size = await save_validated_upload(file, "image")
        result = analyze_image_file(
            file_path=temp_path,
            original_filename=safe_name,
            mime_type=content_type,
            file_size_bytes=byte_size,
            is_demo=False,
        )
        save_analysis(result)
        return result
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image analysis failed: {exc}") from exc
    finally:
        cleanup_temp_file(temp_path)


@router.post("/video")
async def analyze_video_endpoint(
    file: UploadFile = File(...),
    sample_interval_sec: float = Form(1.0),
    max_frames: int = Form(15),
):
    """Validate an uploaded video, extract sampled OpenCV frames, analyze them, and clean up temp media."""
    temp_path = None
    try:
        temp_path, safe_name, content_type, byte_size = await save_validated_upload(file, "video")
        result = analyze_video_file(
            file_path=temp_path,
            original_filename=safe_name,
            mime_type=content_type,
            file_size_bytes=byte_size,
            sample_interval_sec=sample_interval_sec,
            max_frames=max_frames,
            is_demo=False,
        )
        save_analysis(result)
        return result
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Video analysis failed: {exc}") from exc
    finally:
        cleanup_temp_file(temp_path)
