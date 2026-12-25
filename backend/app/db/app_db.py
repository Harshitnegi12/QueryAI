"""Access to the app database (employees, sessions, activity, history)."""
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path

from app.config import settings

SCHEMA = Path(__file__).with_name("schema.sql")

# Columns added after the first version. Older databases get them on start.
NEW_COLUMNS = [
    ("query_history", "dataset", "TEXT NOT NULL DEFAULT 'chinook'"),
    ("query_history", "starred", "INTEGER NOT NULL DEFAULT 0"),
    ("employees", "tour_seen", "INTEGER NOT NULL DEFAULT 0"),
]


def now() -> datetime:
    return datetime.now(UTC).replace(microsecond=0)


@contextmanager
def open_db() -> Iterator[sqlite3.Connection]:
    """Open the database, commit on success and roll back on error."""
    connection = sqlite3.connect(settings.app_db_path, timeout=10, check_same_thread=False)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def create_tables() -> None:
    with open_db() as db:
        db.executescript(SCHEMA.read_text(encoding="utf-8"))
        for table, column, kind in NEW_COLUMNS:
            if column not in [row["name"] for row in db.execute(f"PRAGMA table_info({table})")]:
                db.execute(f"ALTER TABLE {table} ADD COLUMN {column} {kind}")
