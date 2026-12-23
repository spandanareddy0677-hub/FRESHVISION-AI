import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

DB_PATH = Path(__file__).parent / "freshvision.sqlite"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inspections (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                image_name TEXT NOT NULL,
                produce_name TEXT NOT NULL,
                freshness_status TEXT NOT NULL CHECK(freshness_status IN ('Fresh', 'Rotten')),
                confidence REAL NOT NULL,
                model_engine TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def insert_inspection(
    image_name: str,
    produce_name: str,
    freshness_status: str,
    confidence: float,
    model_engine: str,
) -> Dict[str, Any]:
    created_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO inspections (
                image_name, produce_name, freshness_status, confidence, model_engine, created_at
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (image_name, produce_name, freshness_status, round(confidence, 2), model_engine, created_at),
        )
        record_id = cursor.lastrowid
        conn.commit()
    return {
        "id": record_id,
        "imageName": image_name,
        "produceName": produce_name,
        "freshnessStatus": freshness_status,
        "confidence": round(confidence, 2),
        "modelEngine": model_engine,
        "createdAt": created_at,
    }


def list_inspections(status: Optional[str] = None, limit: int = 200) -> List[Dict[str, Any]]:
    safe_limit = max(1, min(limit, 500))
    with get_connection() as conn:
        if status in ("Fresh", "Rotten"):
            rows = conn.execute(
                """
                SELECT id, image_name, produce_name, freshness_status, confidence, model_engine, created_at
                FROM inspections
                WHERE freshness_status = ?
                ORDER BY id DESC
                LIMIT ?
                """,
                (status, safe_limit),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT id, image_name, produce_name, freshness_status, confidence, model_engine, created_at
                FROM inspections
                ORDER BY id DESC
                LIMIT ?
                """,
                (safe_limit,),
            ).fetchall()

    return [
        {
            "id": row["id"],
            "imageName": row["image_name"],
            "produceName": row["produce_name"],
            "freshnessStatus": row["freshness_status"],
            "confidence": row["confidence"],
            "modelEngine": row["model_engine"],
            "createdAt": row["created_at"],
        }
        for row in rows
    ]
