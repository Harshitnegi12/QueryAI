"""Password hashing and session tokens."""
import hashlib
import secrets
from typing import Annotated

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from pydantic import BeforeValidator, Field

_hasher = PasswordHasher()
# Checked when the email is unknown, so both cases take the same time.
_DUMMY_HASH = _hasher.hash(secrets.token_urlsafe(16))


def _without_outer_spaces(password: object) -> object:
    return password.strip() if isinstance(password, str) else password


# A phone keyboard or a copied message easily adds a space that nobody sees.
NewPassword = Annotated[
    str, BeforeValidator(_without_outer_spaces), Field(min_length=8, max_length=128)
]


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    try:
        return _hasher.verify(password_hash or _DUMMY_HASH, password) and bool(password_hash)
    except (VerificationError, InvalidHashError):
        return False


def new_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    """Only this hash is stored, so a leaked database cannot be used to log in."""
    return hashlib.sha256(token.encode()).hexdigest()
