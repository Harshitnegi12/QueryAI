"""The owner's admin account, controlled by ADMIN_EMAIL and ADMIN_PASSWORD at the host.

Online there is no terminal, so the first admin is made from these settings. A new
ADMIN_PASSWORD opens the account again, for example after a forgotten one. No other account
changes. Each password works once: a restart, or an older version
of the site that still runs, cannot bring an old password back.
"""
import logging
import sqlite3

from pydantic import ValidationError

from app.activity import log_activity
from app.config import settings
from app.db.app_db import now
from app.employees import NewEmployee, create_employee, end_sessions, next_employee_code
from app.security import hash_password, verify_password

logger = logging.getLogger(__name__)


def apply_owner_settings(db: sqlite3.Connection) -> None:
    """Runs at every start of the server."""
    if not settings.admin_email or not settings.admin_password or _was_used(db):
        return
    try:
        owner = NewEmployee(
            employee_code=next_employee_code(db),
            name=settings.admin_name,
            email=settings.admin_email.lower(),
            password=settings.admin_password,
            role="admin",
        )
    except ValidationError:
        # The error itself holds the password, so it must not reach the log.
        logger.error("ADMIN_EMAIL is wrong or ADMIN_PASSWORD has under 8 characters. Nothing done.")
        return

    known = db.execute("SELECT id FROM employees WHERE email = ?", (owner.email,)).fetchone()
    if known:
        _open_again(db, known["id"], owner)
    else:
        create_employee(db, owner)
        db.execute("DELETE FROM access_requests WHERE email = ?", (owner.email,))
    db.execute("DELETE FROM failed_logins WHERE email = ?", (owner.email,))
    db.execute(
        "INSERT INTO owner_passwords (password_hash, used_at) VALUES (?, ?)",
        (hash_password(owner.password), now().isoformat()),
    )


def _was_used(db: sqlite3.Connection) -> bool:
    used = db.execute("SELECT password_hash FROM owner_passwords").fetchall()
    return any(verify_password(settings.admin_password, row["password_hash"]) for row in used)


def _open_again(db: sqlite3.Connection, employee_id: int, owner: NewEmployee) -> None:
    db.execute(
        "UPDATE employees SET password_hash = ?, role = 'admin', is_active = 1 WHERE id = ?",
        (hash_password(owner.password), employee_id),
    )
    end_sessions(db, employee_id)
    log_activity(db, employee_id, None, "password_change", "Set again in the host's settings")
