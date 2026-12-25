"""Employee data rules, shared by the API and the create_admin script."""
import sqlite3
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.db.app_db import india_now, now
from app.photos import MAX_PHOTO_TEXT, save_photo
from app.security import NewPassword, hash_password

PUBLIC_COLUMNS = (
    "id, employee_code, name, email, phone, department, role, "
    "joining_date, is_active, tour_seen, theme, photo_at, created_at"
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


class OwnProfile(BaseModel):
    """What employees may change themselves. The email, role and dates stay with the admin."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    department: str = Field(min_length=1, max_length=100)
    phone: str = Field(default="", max_length=30)
    # A picture as base64 text. Left out keeps the photo, and an empty text removes it.
    photo: str | None = Field(default=None, max_length=MAX_PHOTO_TEXT)


class NewEmployee(EmployeeDetails):
    password: NewPassword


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
    values["joining_date"] = values["joining_date"] or india_now().date().isoformat()
    cursor = db.execute(
        "INSERT INTO employees (employee_code, name, email, phone, department, role, "
        "joining_date, password_hash, created_at) VALUES (:employee_code, :name, :email, "
        ":phone, :department, :role, :joining_date, :password_hash, :created_at)",
        values,
    )
    return cursor.lastrowid


def next_employee_code(db: sqlite3.Connection) -> str:
    """The next free ID, such as EMP004."""
    codes = {row[0] for row in db.execute("SELECT employee_code FROM employees")}
    number = len(codes) + 1
    while f"EMP{number:03}" in codes:
        number += 1
    return f"EMP{number:03}"


def set_password(db: sqlite3.Connection, employee_id: int, password: str) -> None:
    """For a forgotten password. Also ends the lock after wrong attempts, and old logins."""
    db.execute(
        "UPDATE employees SET password_hash = ?, unlocked_at = ? WHERE id = ?",
        (hash_password(password), now().isoformat(), employee_id),
    )
    end_sessions(db, employee_id)


def remove_employee(db: sqlite3.Connection, employee_id: int) -> None:
    """Ends the login for good. The row stays, because the activity log needs the name.

    The email and employee ID get a mark, so both are free for a new account.
    """
    mark = f" (removed {employee_id})"
    db.execute(
        "UPDATE employees SET email = email || ?, employee_code = employee_code || ?, "
        "password_hash = '', is_active = 0, removed_at = ? WHERE id = ?",
        (mark, mark, now().isoformat(), employee_id),
    )
    save_photo(db, employee_id, "")
    end_sessions(db, employee_id)


def end_sessions(db: sqlite3.Connection, employee_id: int) -> None:
    """Log the employee out on every device."""
    db.execute(
        "UPDATE sessions SET logout_at = ? WHERE employee_id = ? AND logout_at IS NULL",
        (now().isoformat(), employee_id),
    )
