"""Demo mode endpoints for hackathon/presentation walkthroughs."""

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from app.services.demo_service import ensure_demo_assets, get_demo_catalog, run_demo_analysis

router = APIRouter(prefix="/api/demo", tags=["Demo"])


@router.get("/samples")
def list_demo_samples():
    """Return available synthetic demo image and video sample metadata."""
    return get_demo_catalog()


@router.get("/assets/{asset_kind}")
def get_demo_asset(asset_kind: str):
    """Serve the generated synthetic demo image or video asset for frontend preview."""
    img_path, vid_path = ensure_demo_assets()
    if asset_kind == "image":
        return FileResponse(path=img_path, media_type="image/png", filename=img_path.name)
    if asset_kind == "video":
        media_type = "video/mp4" if vid_path.suffix == ".mp4" else "video/x-msvideo"
        return FileResponse(path=vid_path, media_type=media_type, filename=vid_path.name)
    raise HTTPException(status_code=404, detail="Demo asset not found.")


@router.post("/run/{sample_type}")
def execute_demo_sample(
    sample_type: str,
    mode: str = Query(default="live", pattern="^(live|pregenerated)$"),
):
    """
    Run a clearly-labeled demonstration analysis.
    - mode=live: runs the real pipeline on the synthetic demo asset
    - mode=pregenerated: returns a pre-labeled demonstration result
    """
    if sample_type not in {"image", "video"}:
        raise HTTPException(status_code=400, detail="sample_type must be 'image' or 'video'.")
    try:
        return run_demo_analysis(sample_type=sample_type, mode=mode)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Demo execution failed: {exc}") from exc
