"""Employee data rules, shared by the API and the create_admin script."""
import logging
import sqlite3
from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, ValidationError

from app.config import settings
from app.db.app_db import now
from app.security import hash_password

logger = logging.getLogger(__name__)

PUBLIC_COLUMNS = (
    "id, employee_code, name, email, phone, department, role, "
    "joining_date, is_active, tour_seen, theme, created_at"
)
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class EmployeeDetails(BaseModel):
    employee_code: str = Field(min_length=1, max_length=30)
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(pattern=EMAIL_PATTERN, max_length=200)
    phone: str = Field(default="", max_length=30)
    department: str = Field(default="", max_length=100)
    role: Literal["admin", "employee"] = "employee"
    joining_date: date | None = None


class NewEmployee(EmployeeDetails):
    password: str = Field(min_length=8, max_length=128)


class EmployeeUpdate(EmployeeDetails):
    is_active: bool = True


def to_dict(row: sqlite3.Row) -> dict:
    return {**dict(row), "is_active": bool(row["is_active"])}


def get_employee(db: sqlite3.Connection, employee_id: int) -> dict | None:
    row = db.execute(
        f"SELECT {PUBLIC_COLUMNS} FROM employees WHERE id = ?", (employee_id,)
    ).fetchone()
    return {**to_dict(row), "tour_seen": bool(row["tour_seen"])} if row else None


def create_employee(db: sqlite3.Connection, employee: NewEmployee) -> int:
    """Raises sqlite3.IntegrityError when the email or employee code is taken."""
    return save_employee(db, employee, hash_password(employee.password))


def save_employee(db: sqlite3.Connection, employee: EmployeeDetails, password_hash: str) -> int:
    values = employee.model_dump(mode="json", exclude={"password"})
    values |= {"password_hash": password_hash, "created_at": now().isoformat()}
    cursor = db.execute(
        "INSERT INTO employees (employee_code, name, email, phone, department, role, "
        "joining_date, password_hash, created_at) VALUES (:employee_code, :name, :email, "
        ":phone, :department, :role, :joining_date, :password_hash, :created_at)",
        values,
    )
    return cursor.lastrowid


def create_first_admin(db: sqlite3.Connection) -> None:
    """Online there is no terminal, so the first admin comes from the host's secret settings."""
    if not settings.admin_email or not settings.admin_password:
        return
    if db.execute("SELECT 1 FROM employees WHERE role = 'admin' LIMIT 1").fetchone():
        return
    try:
        admin = NewEmployee(
            employee_code=next_employee_code(db),
            name=settings.admin_name,
            email=settings.admin_email.strip().lower(),
            password=settings.admin_password,
            role="admin",
        )
    except ValidationError:
        # The error itself holds the password, so it must not reach the log.
        logger.error("No admin made: ADMIN_EMAIL is wrong or ADMIN_PASSWORD has under 8 characters.")
        return
    create_employee(db, admin)


def next_employee_code(db: sqlite3.Connection) -> str:
    """The next free ID, such as EMP004."""
    codes = {row[0] for row in db.execute("SELECT employee_code FROM employees")}
    number = len(codes) + 1
    while f"EMP{number:03}" in codes:
        number += 1
    return f"EMP{number:03}"
