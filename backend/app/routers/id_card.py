"""The QR code on an ID card, and the public page that says if the card is valid."""
import secrets
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Response

from app.deps import Database, User
from app.employees import get_employee

router = APIRouter(prefix="/api", tags=["ID card"])

NEEDED = ("name", "department", "phone", "email", "photo_at")
CardCode = Annotated[str, Path(min_length=10, max_length=60)]


@router.post("/auth/card-code")
def my_card_code(db: Database, user: User) -> dict:
    """The random code of the employee's own card. It stays the same for every new print."""
    employee = get_employee(db, user.id)
    if not all(employee[field] for field in NEEDED):
        raise HTTPException(400, "Fill in all your details first.")
    db.execute(
        "UPDATE employees SET card_code = ? WHERE id = ? AND card_code = ''",
        (secrets.token_urlsafe(16), user.id),
    )
    row = db.execute("SELECT card_code FROM employees WHERE id = ?", (user.id,)).fetchone()
    return {"code": row["card_code"]}


@router.get("/verify/{code}")
def verify_card(code: CardCode, db: Database, response: Response) -> dict:
    """Open to everybody who scans a card, so it shows no phone, email or photo."""
    response.headers["Cache-Control"] = "no-store"  # The answer has to be the one of this moment.
    row = db.execute(
        "SELECT name, department, employee_code, joining_date, is_active FROM employees "
        "WHERE card_code = ?",
        (code,),
    ).fetchone()
    if row is None:
        return {"status": "unknown"}
    if not row["is_active"]:
        return {"status": "former"}
    shown = ("name", "department", "employee_code", "joining_date")
    return {"status": "current", **{field: row[field] for field in shown}}
