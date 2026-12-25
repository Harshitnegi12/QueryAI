"""Query history. Employees see their own questions, admins can see everyone's."""
import sqlite3
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.datasets import DATASETS, ChosenData
from app.deps import CurrentUser, Database, User
from app.results import describe

router = APIRouter(prefix="/api/history", tags=["history"])

FILTERS = {
    "all": "1 = 1",
    "right_first_time": "h.status = 'success' AND h.corrections = 0",
    "corrected": "h.status = 'success' AND h.corrections > 0",
    "not_answered": "h.status = 'failed'",
    "starred": "h.starred = 1",
}


class Star(BaseModel):
    starred: bool


@router.get("")
def list_history(
    db: Database,
    user: User,
    data: ChosenData,
    search: Annotated[str, Query(max_length=100)] = "",
    result: Literal["all", "right_first_time", "corrected", "not_answered", "starred"] = "all",
    everyone: bool = False,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[dict]:
    if everyone and not user.is_admin:
        raise HTTPException(403, "Only an admin can see everyone's history.")
    rows = db.execute(
        "SELECT h.id, e.name AS employee_name, h.dataset, h.question, h.title, h.sql, h.status, h.error, "
        "h.corrections, h.row_count, h.duration_ms, h.starred, h.created_at "
        "FROM query_history h JOIN employees e ON e.id = h.employee_id "
        f"WHERE {FILTERS[result]} AND h.dataset = ? AND (? OR h.employee_id = ?) "
        "AND INSTR(LOWER(h.question), LOWER(?)) > 0 ORDER BY h.id DESC LIMIT ? OFFSET ?",
        (data.key, everyone, user.id, search, limit, offset),
    )
    return [dict(row) for row in rows]


@router.get("/stats")
def my_stats(db: Database, user: User, data: ChosenData) -> dict:
    """How the employee's questions went, for the donut chart."""
    row = db.execute(
        "SELECT COALESCE(SUM(status = 'success' AND corrections = 0), 0) AS right_first_time, "
        "COALESCE(SUM(status = 'success' AND corrections > 0), 0) AS corrected, "
        "COALESCE(SUM(status = 'failed'), 0) AS not_answered "
        "FROM query_history WHERE employee_id = ? AND dataset = ?",
        (user.id, data.key),
    ).fetchone()
    return dict(row)


@router.put("/{history_id}/star", status_code=204)
def set_star(history_id: int, star: Star, db: Database, user: User) -> None:
    changed = db.execute(
        "UPDATE query_history SET starred = ? WHERE id = ? AND employee_id = ?",
        (star.starred, history_id, user.id),
    ).rowcount
    if not changed:
        raise HTTPException(404, "This question was not found.")


@router.get("/{history_id}")
def get_answer(history_id: int, db: Database, user: User) -> dict:
    """Run an earlier query again, so an old answer can be opened or turned into a report."""
    return load_answer(db, user, history_id)


def load_answer(db: sqlite3.Connection, user: CurrentUser, history_id: int) -> dict:
    row = db.execute(
        "SELECT id, dataset, question, title, sql FROM query_history "
        "WHERE id = ? AND status = 'success' AND (employee_id = ? OR ?)",
        (history_id, user.id, user.is_admin),
    ).fetchone()
    if row is None:
        raise HTTPException(404, "This answer was not found.")
    data = DATASETS[row["dataset"]]
    result = data.db.run_query(row["sql"])
    return {**dict(row), **result, **describe(result, data.currency)}
