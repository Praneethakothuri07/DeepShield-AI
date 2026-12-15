"""Analysis history query, retrieval, and deletion endpoints."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.database import (
    delete_analysis_by_id,
    get_analysis_by_id,
    get_dashboard_stats,
    list_analyses,
)

router = APIRouter(prefix="/api/history", tags=["History"])


@router.get("")
def get_history(
    search: Optional[str] = Query(default=None, description="Filter by filename substring"),
    media_type: Optional[str] = Query(default=None, description="Filter by 'image' or 'video'"),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    """Return filtered analysis history records along with dashboard aggregate metrics."""
    items = list_analyses(search=search, media_type=media_type, limit=limit, offset=offset)
    stats = get_dashboard_stats()
    return {"items": items, "stats": stats}


@router.get("/{analysis_id}")
def get_history_item(analysis_id: str):
    """Fetch a single stored analysis record by ID."""
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return record


@router.delete("/{analysis_id}")
def delete_history_item(analysis_id: str):
    """Delete an analysis record from SQLite."""
    deleted = delete_analysis_by_id(analysis_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return {"deleted": True, "id": analysis_id}
