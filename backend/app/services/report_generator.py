"""PDF forensic report generator using ReportLab."""

import io
from typing import Any, Dict, List
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.config import APP_NAME, APP_TAGLINE


def build_pdf_report(analysis: Dict[str, Any]) -> bytes:
    """Render a structured, branded PDF verification report from an analysis record."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.6 * inch,
        bottomMargin=0.6 * inch,
        title=f"{APP_NAME} Report - {analysis.get('id', 'Unknown')}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "DeepShieldTitle",
        parent=styles["Heading1"],
        fontSize=19,
        textColor=colors.HexColor("#E2E8F0"),
        spaceAfter=4,
    )
    tagline_style = ParagraphStyle(
        "DeepShieldTagline",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=colors.HexColor("#38BDF8"),
    )
    section_style = ParagraphStyle(
        "DeepShieldSection",
        parent=styles["Heading2"],
        fontSize=12.5,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "DeepShieldBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor("#1E293B"),
    )
    disclaimer_style = ParagraphStyle(
        "DeepShieldDisclaimer",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=12.5,
        textColor=colors.HexColor("#475569"),
    )

    elements: List[Any] = []

    # Header banner
    header_table = Table(
        [
            [
                Paragraph(f"<b>{APP_NAME}</b> — Digital Media Verification Report", title_style),
            ],
            [
                Paragraph(APP_TAGLINE, tagline_style),
            ],
        ],
        colWidths=[7.2 * inch],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#0A101F")),
                ("LEFTPADDING", (0, 0), (-1, -1), 16),
                ("RIGHTPADDING", (0, 0), (-1, -1), 16),
                ("TOPPADDING", (0, 0), (0, 0), 14),
                ("BOTTOMPADDING", (0, 1), (0, 1), 14),
                ("LINEBELOW", (0, 1), (0, 1), 2, colors.HexColor("#06B6D4")),
            ]
        )
    )
    elements.append(header_table)
    elements.append(Spacer(1, 14))

    prediction = analysis.get("prediction", "Inconclusive")
    pred_color = {
        "Likely Authentic": colors.HexColor("#059669"),
        "Potentially Fake": colors.HexColor("#E11D48"),
        "Inconclusive": colors.HexColor("#D97706"),
    }.get(prediction, colors.HexColor("#334155"))

    mode_label = {
        "baseline_prototype": "Baseline Forensic Pipeline (Prototype)",
        "pretrained_model": "Pretrained Neural Model",
        "demo_sample": "Demonstration Sample (Pre-labeled / Prototype)",
    }.get(analysis.get("analysis_mode", ""), analysis.get("analysis_mode", "Unknown"))

    file_kb = round((analysis.get("file_size_bytes", 0)) / 1024, 1)

    # Metadata & Assessment Table
    elements.append(Paragraph("1. Verification Summary & File Metadata", section_style))
    meta_rows = [
        ["Analysis ID", escape(str(analysis.get("id", "N/A"))), "Prediction", escape(str(prediction))],
        ["File Name", Paragraph(escape(str(analysis.get("filename", "N/A"))), body_style), "Confidence Score", f"{analysis.get('confidence_score', 0):.1f}%"],
        ["Media Type", str(analysis.get("media_type", "N/A")).upper(), "Anomaly Score", f"{analysis.get('anomaly_score', 0):.3f}"],
        ["File Size / MIME", Paragraph(escape(f"{file_kb} KB ({analysis.get('mime_type', 'N/A')})"), body_style), "Processing Time", f"{analysis.get('processing_time_ms', 0):.1f} ms"],
        ["Timestamp (UTC)", escape(str(analysis.get("created_at", "N/A"))), "Engine Mode", Paragraph(escape(str(mode_label)), body_style)],
    ]
    meta_table = Table(meta_rows, colWidths=[1.35 * inch, 2.25 * inch, 1.35 * inch, 2.25 * inch])
    meta_table.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTNAME", (3, 0), (3, 0), "Helvetica-Bold"),
                ("TEXTCOLOR", (3, 0), (3, 0), pred_color),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F1F5F9")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    elements.append(meta_table)

    # Explanation
    elements.append(Paragraph("2. Detection Explanation", section_style))
    elements.append(Paragraph(escape(str(analysis.get("explanation", "No explanation available."))), body_style))

    indicators = analysis.get("suspicious_indicators") or []
    if indicators:
        elements.append(Spacer(1, 6))
        for item in indicators:
            elements.append(Paragraph(f"• {escape(str(item))}", body_style))

    # Signal Metrics
    metrics = analysis.get("signal_metrics") or []
    if metrics:
        elements.append(Paragraph("3. Signal & Feature Breakdown", section_style))
        metric_rows = [["Metric", "Measured Value", "Status", "Interpretation"]]
        for m in metrics:
            val_str = f"{m.get('value', '')} {m.get('unit', '')}".strip()
            metric_rows.append(
                [
                    Paragraph(escape(str(m.get("name", ""))), body_style),
                    val_str,
                    str(m.get("status", "")).upper(),
                    Paragraph(escape(str(m.get("description", ""))), disclaimer_style),
                ]
            )
        metrics_table = Table(metric_rows, colWidths=[1.8 * inch, 1.05 * inch, 0.9 * inch, 3.45 * inch])
        metrics_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        elements.append(metrics_table)

    # Video frame summary if applicable
    frame_results = analysis.get("frame_results") or []
    if frame_results:
        elements.append(Paragraph("4. Sampled Video Frame Timeline", section_style))
        frame_rows = [["Frame #", "Timestamp", "Prediction", "Anomaly", "Confidence"]]
        for fr in frame_results[:20]:
            frame_rows.append(
                [
                    str(fr.get("frame_index", 0)),
                    f"{fr.get('timestamp_sec', 0):.2f}s",
                    str(fr.get("prediction", "")),
                    f"{fr.get('anomaly_score', 0):.3f}",
                    f"{fr.get('confidence_score', 0):.1f}%",
                ]
            )
        frame_table = Table(frame_rows, colWidths=[1.0 * inch, 1.2 * inch, 2.0 * inch, 1.5 * inch, 1.5 * inch])
        frame_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        elements.append(frame_table)

    # Limitations & Disclaimer
    elements.append(Paragraph("5. Important Limitations & Scientific Disclaimer", section_style))
    limitations_text = analysis.get("limitations") or (
        "Automated media verification signals are probabilistic indicators and should not be used as sole legal "
        "or forensic proof of authenticity or manipulation."
    )
    model_info = analysis.get("model_info") or {}
    model_disclaimer = model_info.get("disclaimer", "")
    elements.append(Paragraph(escape(str(limitations_text)), disclaimer_style))
    if model_disclaimer:
        elements.append(Spacer(1, 5))
        elements.append(Paragraph(escape(str(model_disclaimer)), disclaimer_style))

    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
