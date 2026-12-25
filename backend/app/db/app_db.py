"""Access to the app database (employees, sessions, activity, history)."""
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path

from app.config import settings

SCHEMA = Path(__file__).with_name("schema.sql")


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
        # Databases made before the shop data existed do not have this column yet.
        columns = [row["name"] for row in db.execute("PRAGMA table_info(query_history)")]
        if "dataset" not in columns:
            db.execute("ALTER TABLE query_history ADD COLUMN dataset TEXT NOT NULL DEFAULT 'chinook'")
