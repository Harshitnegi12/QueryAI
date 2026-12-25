"""Access requests: anyone can ask for an account, and only an admin can approve it."""
import sqlite3
from secrets import randbits

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.activity import log_activity
from app.config import settings
from app.db.app_db import india_now, now, open_db
from app.deps import Admin, ClientIp, Database
from app.employees import (
    EMAIL_PATTERN,
    EmployeeDetails,
    get_employee,
    next_employee_code,
    save_employee,
)
from app.security import NewPassword, hash_password

router = APIRouter(prefix="/api", tags=["access requests"])


class AccessRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(pattern=EMAIL_PATTERN, max_length=200)
    password: NewPassword


@router.post("/access-requests", status_code=202)
def request_access(form: AccessRequest, ip: ClientIp) -> dict:
    """Saves the request, or says plainly why there is nothing new for the admin to approve."""
    with open_db() as db:
        waiting, from_ip = db.execute(
            "SELECT COUNT(*), COALESCE(SUM(ip = ?), 0) FROM access_requests", (ip,)
        ).fetchone()
        has_account = db.execute(
            "SELECT 1 FROM employees WHERE email = ?", (form.email,)
        ).fetchone()
        is_waiting = db.execute(
            "SELECT 1 FROM access_requests WHERE email = ?", (form.email,)
        ).fetchone()
    if has_account:
        raise HTTPException(409, "This email already has an account. Log in, or use another email.")
    if is_waiting:
        raise HTTPException(
            409, "A request with this email is already waiting. Ask your admin to approve it."
        )
    if waiting >= settings.max_waiting_requests or from_ip >= settings.max_requests_per_ip:
        raise HTTPException(429, "Too many requests are waiting. Please ask your admin directly.")

    password_hash = hash_password(form.password)
    with open_db() as db:
        # A random id is never used twice, so an old page cannot approve the wrong person.
        db.execute(
            "INSERT INTO access_requests (id, name, email, password_hash, ip, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING",
            (randbits(48), form.name, form.email, password_hash, ip, now().isoformat()),
        )
    return {"message": "Request sent. You can log in after your admin approves it."}


@router.get("/admin/access-requests")
def list_requests(db: Database, admin: Admin) -> list[dict]:
    rows = db.execute("SELECT id, name, email, created_at FROM access_requests ORDER BY created_at, id")
    return [dict(row) for row in rows]


@router.post("/admin/access-requests/{request_id}/approve", status_code=201)
def approve(request_id: int, db: Database, admin: Admin) -> dict:
    """The new account is always an employee, never an admin."""
    waiting = _take_request(db, request_id)
    details = EmployeeDetails(
        employee_code=next_employee_code(db),
        name=waiting["name"],
        email=waiting["email"],
        role="employee",
        joining_date=india_now().date(),
    )
    try:
        employee_id = save_employee(db, details, waiting["password_hash"])
    except sqlite3.IntegrityError as error:
        raise HTTPException(409, "An employee with this email already exists.") from error
    log_activity(db, admin.id, admin.session_id, "employee_change", f"Approved {details.name}")
    return get_employee(db, employee_id)


@router.post("/admin/access-requests/{request_id}/reject", status_code=204)
def reject(request_id: int, db: Database, admin: Admin) -> None:
    waiting = _take_request(db, request_id)
    log_activity(db, admin.id, admin.session_id, "employee_change", f"Rejected {waiting['name']}")


def _take_request(db: sqlite3.Connection, request_id: int) -> dict:
    """Read the request and remove it from the waiting list."""
    row = db.execute(
        "SELECT name, email, password_hash FROM access_requests WHERE id = ?", (request_id,)
    ).fetchone()
    if row is None:
        raise HTTPException(404, "This request was already handled.")
    db.execute("DELETE FROM access_requests WHERE id = ?", (request_id,))
    return dict(row)
