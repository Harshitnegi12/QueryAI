"""Activity log. Employees see their own record, admins see everyone's."""
import sqlite3
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, Field

from app.activity import log_activity
from app.db.app_db import INDIA_SQL
from app.deps import Admin, Database, User
from app.csv_file import make_csv

router = APIRouter(prefix="/api", tags=["activity"])


class PageView(BaseModel):
    page: str = Field(pattern=r"^/[\w/-]*$", max_length=100)


class LogFilters(BaseModel):
    employee_id: int | None = None
    type: str | None = None
    date_from: date | None = None
    date_to: date | None = None


Filters = Annotated[LogFilters, Depends()]
Limit = Annotated[int, Query(ge=1, le=500)]
Offset = Annotated[int, Query(ge=0)]


def _where(filters: LogFilters) -> tuple[str, list]:
    conditions, params = ["1 = 1"], []
    if filters.employee_id is not None:
        conditions.append("a.employee_id = ?")
        params.append(filters.employee_id)
    if filters.type:
        conditions.append("a.type = ?")
        params.append(filters.type)
    if filters.date_from:
        conditions.append(f"date(a.created_at, {INDIA_SQL}) >= ?")
        params.append(filters.date_from.isoformat())
    if filters.date_to:
        conditions.append(f"date(a.created_at, {INDIA_SQL}) <= ?")
        params.append(filters.date_to.isoformat())
    return " AND ".join(conditions), params


def find_activities(
    db: sqlite3.Connection, filters: LogFilters, limit: int = -1, offset: int = 0
) -> list[dict]:
    """Newest first. A limit of -1 returns every matching row."""
    where, params = _where(filters)
    rows = db.execute(
        "SELECT a.id, a.employee_id, e.name AS employee_name, e.employee_code, "
        "a.type, a.detail, a.created_at "
        "FROM activities a JOIN employees e ON e.id = a.employee_id "
        f"WHERE {where} ORDER BY a.id DESC LIMIT ? OFFSET ?",
        (*params, limit, offset),
    )
    return [dict(row) for row in rows]


def find_sessions(db: sqlite3.Connection, employee_id: int | None, limit: int) -> list[dict]:
    rows = db.execute(
        "SELECT s.id, s.employee_id, e.name AS employee_name, s.login_at, s.last_active_at, "
        "s.logout_at, s.active_seconds, s.ip, s.browser "
        "FROM sessions s JOIN employees e ON e.id = s.employee_id "
        "WHERE ? IS NULL OR s.employee_id = ? ORDER BY s.id DESC LIMIT ?",
        (employee_id, employee_id, limit),
    )
    return [dict(row) for row in rows]


@router.post("/activity/page", status_code=204)
def record_page_view(view: PageView, db: Database, user: User) -> None:
    log_activity(db, user.id, user.session_id, "page_view", view.page)


@router.post("/activity/heartbeat", status_code=204)
def heartbeat(user: User) -> None:
    """The page calls this while the employee is active. Login checks add the time."""


@router.get("/activity/me")
def my_activity(db: Database, user: User, limit: Limit = 50, offset: Offset = 0) -> list[dict]:
    return find_activities(db, LogFilters(employee_id=user.id), limit, offset)


@router.get("/activity/me/progress")
def my_progress(db: Database, user: User) -> dict:
    """Which "Get started" steps on the home page are done."""
    row = db.execute(
        "SELECT MAX(type = 'question') AS asked_question, "
        "MAX(type = 'page_view' AND detail = '/studio') AS opened_chart, "
        "MAX(type = 'export') AS exported_report FROM activities WHERE employee_id = ?",
        (user.id,),
    ).fetchone()
    return {step: bool(done) for step, done in dict(row).items()}


@router.get("/activity/me/sessions")
def my_sessions(db: Database, user: User, limit: Limit = 50) -> list[dict]:
    return find_sessions(db, user.id, limit)


@router.get("/admin/activity")
def all_activity(
    db: Database, admin: Admin, filters: Filters, limit: Limit = 50, offset: Offset = 0
) -> list[dict]:
    return find_activities(db, filters, limit, offset)


@router.get("/admin/activity/hours")
def activity_by_hour(db: Database, admin: Admin, filters: Filters) -> list[int]:
    """How much was done in each hour of the day, from midnight on."""
    where, params = _where(filters)
    rows = db.execute(
        f"SELECT CAST(strftime('%H', a.created_at, {INDIA_SQL}) AS INTEGER) AS hour, "
        f"COUNT(*) AS total FROM activities a WHERE {where} GROUP BY hour",
        params,
    )
    totals = {row["hour"]: row["total"] for row in rows}
    return [totals.get(hour, 0) for hour in range(24)]


@router.get("/admin/activity/sessions")
def all_sessions(
    db: Database, admin: Admin, employee_id: int | None = None, limit: Limit = 100
) -> list[dict]:
    return find_sessions(db, employee_id, limit)


@router.get("/admin/activity/failed-logins")
def failed_logins(db: Database, admin: Admin, limit: Limit = 100) -> list[dict]:
    rows = db.execute(
        "SELECT id, email, attempted_at, ip, browser FROM failed_logins ORDER BY id DESC LIMIT ?",
        (limit,),
    )
    return [dict(row) for row in rows]


@router.get("/admin/activity/export")
def export_activity(db: Database, admin: Admin, filters: Filters) -> Response:
    columns = ["created_at", "employee_code", "employee_name", "type", "detail"]
    rows = [[row[column] for column in columns] for row in find_activities(db, filters)]

    log_activity(db, admin.id, admin.session_id, "export", "Activity log CSV")
    return Response(
        make_csv(columns, rows),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="activity-log.csv"'},
    )
