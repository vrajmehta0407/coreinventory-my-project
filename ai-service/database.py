"""
Read/write SQLite connection for the AI service.
Reads from the same inventory.sqlite used by Node.js backend.
"""
import sqlite3
import os
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "db" / "inventory.sqlite"


def get_connection() -> sqlite3.Connection:
    """Return a sqlite3 connection with row_factory set for dict-like rows."""
    if not DB_PATH.exists():
        raise FileNotFoundError(f"Database not found at {DB_PATH}")
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn
