"""Employee data rules, shared by the API and the create_admin script."""
import sqlite3
from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

from app.db.app_db import now
from app.security import hash_password

PUBLIC_COLUMNS = (
    "id, employee_code, name, email, phone, department, role, "
    "joining_date, is_active, created_at"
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
    return to_dict(row) if row else None


def create_employee(db: sqlite3.Connection, employee: NewEmployee) -> int:
    """Raises sqlite3.IntegrityError when the email or employee code is taken."""
    values = employee.model_dump(mode="json", exclude={"password"})
    values |= {
        "password_hash": hash_password(employee.password),
        "created_at": now().isoformat(),
    }
    cursor = db.execute(
        "INSERT INTO employees (employee_code, name, email, phone, department, role, "
        "joining_date, password_hash, created_at) VALUES (:employee_code, :name, :email, "
        ":phone, :department, :role, :joining_date, :password_hash, :created_at)",
        values,
    )
    return cursor.lastrowid
