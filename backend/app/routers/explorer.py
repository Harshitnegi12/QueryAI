"""Database Explorer: tables, columns, keys, sample rows and stats."""
from fastapi import APIRouter, HTTPException

from app.datasets import ChosenData
from app.db.business import BusinessDb
from app.deps import User

router = APIRouter(prefix="/api/explorer", tags=["explorer"])

PREVIEW_ROWS = 50


@router.get("/tables")
def get_tables(data: ChosenData, user: User) -> list[dict]:
    db = data.db
    return [
        {**db.describe_table(table), "row_count": _count_rows(db, table)}
        for table in db.list_tables()
    ]


@router.get("/tables/{table}")
def get_table(table: str, data: ChosenData, user: User) -> dict:
    db = data.db
    # Table names cannot be query parameters, so only known names are allowed.
    if table not in db.list_tables():
        raise HTTPException(404, "Table not found.")

    details = db.describe_table(table)
    return {
        **details,
        "row_count": _count_rows(db, table),
        "preview": db.run_query(f'SELECT * FROM "{table}"', row_limit=PREVIEW_ROWS),
        "stats": [_column_stats(db, table, column["name"]) for column in details["columns"]],
    }


def _count_rows(db: BusinessDb, table: str) -> int:
    return db.fetch_all(f'SELECT COUNT(*) AS total FROM "{table}"')[0]["total"]


def _column_stats(db: BusinessDb, table: str, column: str) -> dict:
    stats = db.fetch_all(
        f'SELECT COUNT(DISTINCT "{column}") AS distinct_values, '
        f'COUNT(*) - COUNT("{column}") AS empty_values, '
        f'MIN("{column}") AS minimum, MAX("{column}") AS maximum FROM "{table}"'
    )[0]
    return {"column": column, **stats}
