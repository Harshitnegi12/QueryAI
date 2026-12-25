"""Employee photos: checked, made small and kept in the app database."""
import base64
import binascii
import io
import sqlite3

from app.db.app_db import now

MAX_PHOTO_TEXT = 1_000_000  # The page sends about 60 KB.
MAX_SIDE = 2000
SIDE = 400
WRONG_PHOTO = "This photo could not be read. Please pick a JPG or PNG picture."


def make_photo(text: str) -> str:
    """Draws the picture again as a small square JPEG, so nothing else in the file is kept.

    Raises ValueError when it is not a picture.
    """
    from PIL import Image, ImageOps  # Slow to load and rarely needed.

    try:
        with Image.open(
            io.BytesIO(base64.b64decode(text, validate=True)), formats=("JPEG", "PNG")
        ) as picture:
            if max(picture.size) > MAX_SIDE:
                raise ValueError(WRONG_PHOTO)
            small = ImageOps.fit(picture.convert("RGB"), (SIDE, SIDE))
    except (OSError, SyntaxError, binascii.Error) as error:
        raise ValueError(WRONG_PHOTO) from error
    output = io.BytesIO()
    small.save(output, "JPEG", quality=85)
    return base64.b64encode(output.getvalue()).decode()


def save_photo(db: sqlite3.Connection, employee_id: int, image: str) -> None:
    """An empty image removes the photo."""
    db.execute("DELETE FROM photos WHERE employee_id = ?", (employee_id,))
    if image:
        db.execute("INSERT INTO photos (employee_id, image) VALUES (?, ?)", (employee_id, image))
    db.execute(
        "UPDATE employees SET photo_at = ? WHERE id = ?",
        (now().isoformat() if image else "", employee_id),
    )


def read_photo(db: sqlite3.Connection, employee_id: int) -> bytes | None:
    row = db.execute("SELECT image FROM photos WHERE employee_id = ?", (employee_id,)).fetchone()
    return base64.b64decode(row["image"]) if row else None
