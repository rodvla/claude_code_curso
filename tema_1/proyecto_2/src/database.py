"""SQLite connection and table initialization."""
import sqlite3
from pathlib import Path

# Default DB path lives next to the project root.
DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "todos.db"

_SCHEMA = """
CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'done'))
);
"""


def get_connection(db_path: str | Path | None = None) -> sqlite3.Connection:
    """Return a SQLite connection configured to return rows as dictionaries."""
    path = str(db_path) if db_path is not None else str(DEFAULT_DB_PATH)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    # Enforce FKs (none here, but cheap to set).
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(db_path: str | Path | None = None) -> None:
    """Create the todos table if it does not exist."""
    conn = get_connection(db_path)
    try:
        conn.executescript(_SCHEMA)
        conn.commit()
    finally:
        conn.close()


def row_to_dict(row: sqlite3.Row | None) -> dict | None:
    """Convert a sqlite3.Row to a plain dict, or None if row is None."""
    return {key: row[key] for key in row.keys()} if row is not None else None
