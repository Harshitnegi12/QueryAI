"""Records what each employee does."""
import sqlite3
from typing import Literal

from app.db.app_db import now

ActivityType = Literal[
    "login", "logout", "page_view", "question", "export", "employee_change", "password_change"
]


def log_activity(
    db: sqlite3.Connection,
    employee_id: int,
    session_id: int | None,
    activity_type: ActivityType,
    detail: str = "",
) -> None:
    db.execute(
        "INSERT INTO activities (employee_id, session_id, type, detail, created_at) "
        "VALUES (?, ?, ?, ?, ?)",
        (employee_id, session_id, activity_type, detail, now().isoformat()),
    )
