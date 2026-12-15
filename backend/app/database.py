"""SQLite database initialization and CRUD helpers for DeepShield AI."""

import json
import sqlite3
from contextlib import contextmanager
from typing import Any, Dict, Generator, List, Optional

from app.config import DB_PATH

DEFAULT_SETTINGS: Dict[str, Any] = {
    "default_sample_interval_sec": 1.0,
    "default_max_frames": 15,
    "inconclusive_threshold": 0.42,
    "suspicious_threshold": 0.62,
    "auto_cleanup_temp": True,
    "show_demo_banner": True,
}


@contextmanager
def get_connection() -> Generator[sqlite3.Connection, None, None]:
    """Yield a SQLite connection with row dictionary access and WAL concurrency enabled."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=5000;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create database tables and default settings if they do not exist."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                media_type TEXT NOT NULL,
                file_size_bytes INTEGER NOT NULL,
                mime_type TEXT NOT NULL,
                prediction TEXT NOT NULL,
                confidence_score REAL NOT NULL,
                anomaly_score REAL NOT NULL,
                processing_time_ms REAL NOT NULL,
                analysis_mode TEXT NOT NULL,
                is_demo INTEGER NOT NULL DEFAULT 0,
                explanation TEXT NOT NULL,
                details_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_analyses_created_at
            ON analyses (created_at DESC)
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_analyses_media_type
            ON analyses (media_type)
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value_json TEXT NOT NULL
            )
            """
        )
        for key, value in DEFAULT_SETTINGS.items():
            conn.execute(
                """
                INSERT OR IGNORE INTO settings (key, value_json)
                VALUES (?, ?)
                """,
                (key, json.dumps(value)),
            )


def _row_to_analysis(row: sqlite3.Row) -> Dict[str, Any]:
    """Convert a SQLite row into a structured analysis dictionary."""
    details = json.loads(row["details_json"])
    return {
        "id": row["id"],
        "filename": row["filename"],
        "media_type": row["media_type"],
        "file_size_bytes": row["file_size_bytes"],
        "mime_type": row["mime_type"],
        "prediction": row["prediction"],
        "confidence_score": row["confidence_score"],
        "anomaly_score": row["anomaly_score"],
        "processing_time_ms": row["processing_time_ms"],
        "analysis_mode": row["analysis_mode"],
        "is_demo": bool(row["is_demo"]),
        "explanation": row["explanation"],
        "created_at": row["created_at"],
        **details,
    }


def save_analysis(record: Dict[str, Any]) -> None:
    """Insert or replace an analysis record in SQLite."""
    core_keys = {
        "id",
        "filename",
        "media_type",
        "file_size_bytes",
        "mime_type",
        "prediction",
        "confidence_score",
        "anomaly_score",
        "processing_time_ms",
        "analysis_mode",
        "is_demo",
        "explanation",
        "created_at",
    }
    details = {k: v for k, v in record.items() if k not in core_keys}

    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO analyses (
                id, filename, media_type, file_size_bytes, mime_type,
                prediction, confidence_score, anomaly_score, processing_time_ms,
                analysis_mode, is_demo, explanation, details_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["id"],
                record["filename"],
                record["media_type"],
                record["file_size_bytes"],
                record["mime_type"],
                record["prediction"],
                record["confidence_score"],
                record["anomaly_score"],
                record["processing_time_ms"],
                record["analysis_mode"],
                1 if record.get("is_demo") else 0,
                record["explanation"],
                json.dumps(details),
                record["created_at"],
            ),
        )


def list_analyses(
    search: Optional[str] = None,
    media_type: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
) -> List[Dict[str, Any]]:
    """Query stored analyses with optional filename search and media type filter."""
    clauses: List[str] = []
    params: List[Any] = []

    if search and search.strip():
        clauses.append("LOWER(filename) LIKE ?")
        params.append(f"%{search.strip().lower()}%")

    if media_type and media_type.lower() in {"image", "video"}:
        clauses.append("media_type = ?")
        params.append(media_type.lower())

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    query = f"""
        SELECT * FROM analyses
        {where_sql}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
    """
    params.extend([limit, offset])

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
    return [_row_to_analysis(row) for row in rows]


def get_analysis_by_id(analysis_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve a single analysis record by ID."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM analyses WHERE id = ?",
            (analysis_id,),
        ).fetchone()
    return _row_to_analysis(row) if row else None


def delete_analysis_by_id(analysis_id: str) -> bool:
    """Delete an analysis record by ID and return whether a row was removed."""
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM analyses WHERE id = ?",
            (analysis_id,),
        )
        return cursor.rowcount > 0


def get_dashboard_stats() -> Dict[str, Any]:
    """Compute aggregate statistics and chart series across all saved analyses."""
    with get_connection() as conn:
        summary_row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_analyzed,
                SUM(CASE WHEN prediction = 'Likely Authentic' THEN 1 ELSE 0 END) AS authentic_count,
                SUM(CASE WHEN prediction = 'Potentially Fake' THEN 1 ELSE 0 END) AS manipulated_count,
                SUM(CASE WHEN prediction = 'Inconclusive' THEN 1 ELSE 0 END) AS inconclusive_count,
                AVG(processing_time_ms) AS avg_processing_time_ms
            FROM analyses
            """
        ).fetchone()

        recent_rows = conn.execute(
            """
            SELECT id, filename, media_type, prediction, confidence_score, anomaly_score,
                   processing_time_ms, analysis_mode, is_demo, created_at
            FROM analyses
            ORDER BY created_at DESC
            LIMIT 14
            """
        ).fetchall()

    recent_series = [
        {
            "id": row["id"],
            "label": row["filename"][:14] + ("..." if len(row["filename"]) > 14 else ""),
            "filename": row["filename"],
            "media_type": row["media_type"],
            "prediction": row["prediction"],
            "confidence_score": round(row["confidence_score"], 1),
            "anomaly_score": round(row["anomaly_score"] * 100, 1),
            "processing_time_ms": round(row["processing_time_ms"], 1),
            "created_at": row["created_at"],
        }
        for row in reversed(recent_rows)
    ]

    return {
        "total_analyzed": summary_row["total_analyzed"] or 0,
        "authentic_count": summary_row["authentic_count"] or 0,
        "manipulated_count": summary_row["manipulated_count"] or 0,
        "inconclusive_count": summary_row["inconclusive_count"] or 0,
        "avg_processing_time_ms": round(summary_row["avg_processing_time_ms"] or 0.0, 1),
        "recent_series": recent_series,
    }


def get_settings() -> Dict[str, Any]:
    """Fetch persisted application settings merged with defaults."""
    settings = dict(DEFAULT_SETTINGS)
    with get_connection() as conn:
        rows = conn.execute("SELECT key, value_json FROM settings").fetchall()
    for row in rows:
        try:
            settings[row["key"]] = json.loads(row["value_json"])
        except json.JSONDecodeError:
            continue
    return settings


def update_settings(updates: Dict[str, Any]) -> Dict[str, Any]:
    """Persist allowed settings keys into SQLite."""
    current = get_settings()
    with get_connection() as conn:
        for key, value in updates.items():
            if key in DEFAULT_SETTINGS:
                current[key] = value
                conn.execute(
                    """
                    INSERT OR REPLACE INTO settings (key, value_json)
                    VALUES (?, ?)
                    """,
                    (key, json.dumps(value)),
                )
    return current
