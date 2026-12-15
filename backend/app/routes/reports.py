"""Downloadable PDF report endpoints."""

import io

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from app.database import get_analysis_by_id
from app.services.report_generator import build_pdf_report

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("/{analysis_id}/pdf")
def download_pdf_report(analysis_id: str):
    """Generate and stream a downloadable PDF verification report for an analysis ID."""
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail="Analysis record not found.")

    pdf_bytes = build_pdf_report(record)
    safe_id = "".join(ch for ch in analysis_id if ch.isalnum() or ch in {"-", "_"}) or "report"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="DeepShield_Report_{safe_id}.pdf"'
        },
    )
