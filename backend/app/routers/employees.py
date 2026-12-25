"""Admin panel: create, edit and deactivate employees."""
import sqlite3
from datetime import timedelta

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.activity import log_activity
from app.db.app_db import now
from app.deps import Admin, Database
from app.employees import EmployeeUpdate, NewEmployee, create_employee, get_employee, to_dict
from app.security import hash_password

router = APIRouter(prefix="/api/admin/employees", tags=["employees"])

DUPLICATE_MESSAGE = "This email or employee ID is already in use."


class PasswordReset(BaseModel):
    password: str = Field(min_length=8, max_length=128)


@router.get("")
def list_employees(db: Database, admin: Admin) -> list[dict]:
    week_ago = (now() - timedelta(days=7)).isoformat()
    rows = db.execute(
        "SELECT e.id, e.employee_code, e.name, e.email, e.phone, e.department, e.role, "
        "e.joining_date, e.is_active, e.created_at, MAX(s.last_active_at) AS last_active_at, "
        "COALESCE(SUM(s.active_seconds), 0) AS active_seconds, "
        "COALESCE(SUM(CASE WHEN s.login_at >= ? THEN s.active_seconds END), 0) AS week_seconds "
        "FROM employees e LEFT JOIN sessions s ON s.employee_id = e.id "
        "GROUP BY e.id ORDER BY e.name",
        (week_ago,),
    )
    return [to_dict(row) for row in rows]


@router.post("", status_code=201)
def add_employee(form: NewEmployee, db: Database, admin: Admin) -> dict:
    try:
        employee_id = create_employee(db, form)
    except sqlite3.IntegrityError as error:
        raise HTTPException(409, DUPLICATE_MESSAGE) from error
    log_activity(db, admin.id, admin.session_id, "employee_change", f"Added {form.name}")
    return get_employee(db, employee_id)


@router.put("/{employee_id}")
def update_employee(employee_id: int, form: EmployeeUpdate, db: Database, admin: Admin) -> dict:
    _require_employee(db, employee_id)
    if employee_id == admin.id and (form.role != "admin" or not form.is_active):
        raise HTTPException(400, "You cannot remove your own admin access.")

    try:
        db.execute(
            "UPDATE employees SET employee_code = :employee_code, name = :name, email = :email, "
            "phone = :phone, department = :department, role = :role, "
            "joining_date = :joining_date, is_active = :is_active WHERE id = :id",
            {**form.model_dump(mode="json"), "id": employee_id},
        )
    except sqlite3.IntegrityError as error:
        raise HTTPException(409, DUPLICATE_MESSAGE) from error

    if not form.is_active:
        _end_sessions(db, employee_id)
    log_activity(db, admin.id, admin.session_id, "employee_change", f"Updated {form.name}")
    return get_employee(db, employee_id)


@router.post("/{employee_id}/password", status_code=204)
def reset_password(employee_id: int, form: PasswordReset, db: Database, admin: Admin) -> None:
    employee = _require_employee(db, employee_id)
    if employee_id == admin.id:
        raise HTTPException(400, "Change your own password from your profile.")
    db.execute(
        "UPDATE employees SET password_hash = ? WHERE id = ?",
        (hash_password(form.password), employee_id),
    )
    _end_sessions(db, employee_id)
    log_activity(
        db, admin.id, admin.session_id, "employee_change", f"Reset password of {employee['name']}"
    )


def _require_employee(db: sqlite3.Connection, employee_id: int) -> dict:
    employee = get_employee(db, employee_id)
    if employee is None:
        raise HTTPException(404, "Employee not found.")
    return employee


def _end_sessions(db: sqlite3.Connection, employee_id: int) -> None:
    db.execute(
        "UPDATE sessions SET logout_at = ? WHERE employee_id = ? AND logout_at IS NULL",
        (now().isoformat(), employee_id),
    )
