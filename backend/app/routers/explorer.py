"""Database Explorer: tables, columns, keys, sample rows and stats."""
from fastapi import APIRouter, HTTPException

from app.db import chinook
from app.deps import User

router = APIRouter(prefix="/api/explorer", tags=["explorer"])

PREVIEW_ROWS = 50


@router.get("/tables")
def get_tables(user: User) -> list[dict]:
    return [
        {**chinook.describe_table(table), "row_count": _count_rows(table)}
        for table in chinook.list_tables()
    ]


@router.get("/tables/{table}")
def get_table(table: str, user: User) -> dict:
    # Table names cannot be query parameters, so only known names are allowed.
    if table not in chinook.list_tables():
        raise HTTPException(404, "Table not found.")

    details = chinook.describe_table(table)
    return {
        **details,
        "row_count": _count_rows(table),
        "preview": chinook.run_query(f'SELECT * FROM "{table}"', row_limit=PREVIEW_ROWS),
        "stats": [_column_stats(table, column["name"]) for column in details["columns"]],
    }


def _count_rows(table: str) -> int:
    return chinook.fetch_all(f'SELECT COUNT(*) AS total FROM "{table}"')[0]["total"]


def _column_stats(table: str, column: str) -> dict:
    stats = chinook.fetch_all(
        f'SELECT COUNT(DISTINCT "{column}") AS distinct_values, '
        f'COUNT(*) - COUNT("{column}") AS empty_values, '
        f'MIN("{column}") AS minimum, MAX("{column}") AS maximum FROM "{table}"'
    )[0]
    return {"column": column, **stats}
