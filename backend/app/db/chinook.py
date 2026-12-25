"""Read-only access to the Chinook business database."""
import sqlite3
import time
from contextlib import closing

from app.config import settings


class QueryTimeout(Exception):
    """The query ran longer than the allowed time."""


def connect() -> sqlite3.Connection:
    connection = sqlite3.connect(f"{settings.chinook_path.as_uri()}?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA query_only = ON")
    return connection


def run_query(sql: str, params: tuple = (), row_limit: int | None = None) -> dict:
    """Run one query with a time limit and a row limit."""
    limit = row_limit or settings.query_row_limit
    deadline = time.monotonic() + settings.query_timeout_seconds

    with closing(connect()) as connection:
        connection.set_progress_handler(lambda: time.monotonic() > deadline, 10_000)
        try:
            cursor = connection.execute(sql, params)
            rows = cursor.fetchmany(limit + 1)
        except sqlite3.OperationalError as error:
            if "interrupted" in str(error):
                raise QueryTimeout("The query took too long.") from error
            raise
        return {
            "columns": [column[0] for column in cursor.description or []],
            "rows": [list(row) for row in rows[:limit]],
            "truncated": len(rows) > limit,
        }


def fetch_all(sql: str, params: tuple | dict = ()) -> list[dict]:
    """Run one of our own fixed queries and return a list of dicts."""
    with closing(connect()) as connection:
        return [dict(row) for row in connection.execute(sql, params)]


def list_tables() -> list[str]:
    rows = fetch_all(
        "SELECT name FROM sqlite_master "
        "WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    )
    return [row["name"] for row in rows]


def describe_table(table: str) -> dict:
    """Columns and foreign keys of a table. The name must come from list_tables()."""
    foreign_keys = [
        {
            "column": row["from"],
            "references_table": row["table"],
            "references_column": row["to"],
        }
        for row in fetch_all(f'PRAGMA foreign_key_list("{table}")')
    ]
    foreign_columns = {key["column"] for key in foreign_keys}
    columns = [
        {
            "name": row["name"],
            "type": row["type"],
            "nullable": not row["notnull"],
            "primary_key": row["pk"] > 0,
            "foreign_key": row["name"] in foreign_columns,
        }
        for row in fetch_all(f'PRAGMA table_info("{table}")')
    ]
    return {"name": table, "columns": columns, "foreign_keys": foreign_keys}
