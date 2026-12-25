"""Read-only access to a business database, such as the shop or Chinook."""
import math
import sqlite3
import time
from contextlib import closing
from pathlib import Path

from app.config import settings

MAX_VALUE_BYTES = 1_000_000


class QueryTimeout(Exception):
    """The query ran longer than the allowed time."""


class UnsafeQuery(Exception):
    """The SQL is not a single SELECT on the tables of this database."""


def _allow_only_reading(tables: set[str]):
    """SQLite asks this function before every step of a query."""

    def authorize(action: int, first: str | None, second: str | None, *_: object) -> int:
        if action in (sqlite3.SQLITE_SELECT, sqlite3.SQLITE_RECURSIVE):
            return sqlite3.SQLITE_OK
        if action == sqlite3.SQLITE_READ and first in tables:
            return sqlite3.SQLITE_OK
        if action == sqlite3.SQLITE_FUNCTION and second != "load_extension":
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY

    return authorize


def _json_safe(value: object) -> object:
    if isinstance(value, bytes):
        return "(binary data)"
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value


class BusinessDb:
    def __init__(self, path: Path) -> None:
        self.path = path

    def connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(f"{self.path.as_uri()}?mode=ro", uri=True)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA query_only = ON")
        return connection

    def _connect_guarded(self) -> sqlite3.Connection:
        """A connection for SQL we did not write ourselves."""
        tables = set(self.list_tables())
        connection = self.connect()
        # Without this, SQLite treats a wrong column name in "quotes" as plain text.
        connection.setconfig(sqlite3.SQLITE_DBCONFIG_DQS_DML, False)
        connection.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, MAX_VALUE_BYTES)
        connection.set_authorizer(_allow_only_reading(tables))
        return connection

    def check_query(self, sql: str) -> None:
        """Raise UnsafeQuery unless this is one SELECT on real tables and columns."""
        with closing(self._connect_guarded()) as connection:
            try:
                # EXPLAIN prepares the query, so every name is checked, but does not run it.
                connection.execute(f"EXPLAIN {sql}")
            except (sqlite3.Error, sqlite3.Warning) as error:
                raise UnsafeQuery(str(error)) from error

    def run_query(self, sql: str, params: tuple = (), row_limit: int | None = None) -> dict:
        """Run one SELECT with a time limit and a row limit."""
        limit = row_limit or settings.query_row_limit
        deadline = time.monotonic() + settings.query_timeout_seconds

        with closing(self._connect_guarded()) as connection:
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
                "rows": [[_json_safe(value) for value in row] for row in rows[:limit]],
                "truncated": len(rows) > limit,
            }

    def fetch_all(self, sql: str, params: tuple | dict = ()) -> list[dict]:
        """Run one of our own fixed queries and return a list of dicts."""
        with closing(self.connect()) as connection:
            return [dict(row) for row in connection.execute(sql, params)]

    def list_tables(self) -> list[str]:
        rows = self.fetch_all(
            "SELECT name FROM sqlite_master "
            "WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        )
        return [row["name"] for row in rows]

    def describe_table(self, table: str) -> dict:
        """Columns and foreign keys of a table. The name must come from self.list_tables()."""
        foreign_keys = [
            {
                "column": row["from"],
                "references_table": row["table"],
                "references_column": row["to"],
            }
            for row in self.fetch_all(f'PRAGMA foreign_key_list("{table}")')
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
            for row in self.fetch_all(f'PRAGMA table_info("{table}")')
        ]
        return {"name": table, "columns": columns, "foreign_keys": foreign_keys}
