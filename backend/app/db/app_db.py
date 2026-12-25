"""Access to the app database (employees, sessions, activity, history)."""
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path

from app.config import settings
from app.db.turso import TursoDb

SCHEMA = Path(__file__).with_name("schema.sql")

# Times are stored in UTC. This turns them into the time in India, in Python and in SQL.
INDIA_OFFSET = timedelta(hours=5, minutes=30)
INDIA_SQL = "'+330 minutes'"

# Columns added after the first version. Older databases get them on start.
NEW_COLUMNS = [
    ("query_history", "dataset", "TEXT NOT NULL DEFAULT 'chinook'"),
    ("query_history", "starred", "INTEGER NOT NULL DEFAULT 0"),
    ("employees", "tour_seen", "INTEGER NOT NULL DEFAULT 0"),
    ("employees", "theme", "TEXT NOT NULL DEFAULT ''"),
    ("employees", "unlocked_at", "TEXT NOT NULL DEFAULT ''"),
    ("employees", "removed_at", "TEXT NOT NULL DEFAULT ''"),
]


def now() -> datetime:
    return datetime.now(UTC).replace(microsecond=0)


def india_now() -> datetime:
    """The time in India, wherever the server runs."""
    return now() + INDIA_OFFSET


@contextmanager
def open_db() -> Iterator[sqlite3.Connection]:
    """Open the database, commit on success and roll back on error."""
    connection = _connect()
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def _connect() -> sqlite3.Connection:
    """A file on the laptop, or Turso when the app runs on the internet."""
    if settings.turso_url:
        return TursoDb(settings.turso_url, settings.turso_token)
    connection = sqlite3.connect(settings.app_db_path, timeout=10, check_same_thread=False)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def create_tables() -> None:
    with open_db() as db:
        db.executescript(SCHEMA.read_text(encoding="utf-8"))
        for table, column, kind in NEW_COLUMNS:
            if column not in [row["name"] for row in db.execute(f"PRAGMA table_info({table})")]:
                db.execute(f"ALTER TABLE {table} ADD COLUMN {column} {kind}")
