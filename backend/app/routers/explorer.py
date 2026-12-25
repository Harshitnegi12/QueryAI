"""Database Explorer: tables, columns, keys, sample rows and stats."""
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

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
    _check_name(db, table)
    details = db.describe_table(table)
    return {
        **details,
        "row_count": _count_rows(db, table),
        "stats": [_column_stats(db, table, column["name"]) for column in details["columns"]],
    }


@router.get("/tables/{table}/rows")
def get_rows(
    table: str, data: ChosenData, user: User, search: Annotated[str, Query(max_length=100)] = ""
) -> dict:
    """The first rows that hold the text in any column."""
    db = data.db
    _check_name(db, table)
    columns = [column["name"] for column in db.describe_table(table)["columns"]]
    matches = " OR ".join(f'INSTR(LOWER("{name}"), LOWER(?)) > 0' for name in columns)
    return db.run_query(
        f'SELECT * FROM "{table}" WHERE {matches}' if search else f'SELECT * FROM "{table}"',
        (search,) * len(columns) if search else (),
        row_limit=PREVIEW_ROWS,
    )


def _check_name(db: BusinessDb, table: str) -> None:
    """Table names cannot be query parameters, so only known names are allowed."""
    if table not in db.list_tables():
        raise HTTPException(404, "Table not found.")


def _count_rows(db: BusinessDb, table: str) -> int:
    return db.fetch_all(f'SELECT COUNT(*) AS total FROM "{table}"')[0]["total"]


def _column_stats(db: BusinessDb, table: str, column: str) -> dict:
    stats = db.fetch_all(
        f'SELECT COUNT(DISTINCT "{column}") AS distinct_values, '
        f'COUNT(*) - COUNT("{column}") AS empty_values, '
        f'MIN("{column}") AS minimum, MAX("{column}") AS maximum FROM "{table}"'
    )[0]
    return {"column": column, **stats}
