"""All settings live here. Secrets are read from backend/.env."""
import os
from pathlib import Path
from typing import Annotated

from pydantic import AliasChoices, BeforeValidator, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


def without_quotes(value: str) -> str:
    """Values are often pasted with the spaces and quotes around them."""
    value = value.strip()
    is_quoted = len(value) > 1 and value[0] == value[-1] and value[0] in "\"'"
    return value[1:-1] if is_quoted else value


Pasted = Annotated[str, BeforeValidator(without_quotes)]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env", extra="ignore", hide_input_in_errors=True
    )

    shop_path: Path = BACKEND_DIR / "data" / "shop.sqlite"
    # Made by scripts/make_music.py. For the original Chinook, set CHINOOK_PATH=data/chinook.sqlite
    chinook_path: Path = BACKEND_DIR / "data" / "music.sqlite"
    app_db_path: Path = BACKEND_DIR / "data" / "app.sqlite"

    session_hours: int = 12
    idle_minutes: int = 15
    max_failed_logins: int = 5
    lockout_minutes: int = 15
    max_waiting_requests: int = 30  # People waiting for approval at the same time.
    max_requests_per_ip: int = 3
    max_failed_logins_per_ip: int = 60  # Friends on one Wi-Fi share an address.

    # Set by the host, see the README. On a laptop these stay as they are.
    vercel: bool = False  # Vercel sets this by itself.
    online: bool = False  # Safer cookies, no API page, question limits. On by itself at Vercel.
    website_path: Path = BACKEND_DIR.parent / "frontend" / "dist"
    turso_url: Pasted = Field("", validation_alias=AliasChoices("turso_url", "turso_database_url"))
    turso_token: Pasted = Field("", validation_alias=AliasChoices("turso_token", "turso_auth_token"))
    admin_name: Pasted = "Admin"  # The owner's account, see app/owner.py.
    admin_email: Pasted = ""
    admin_password: Pasted = ""
    questions_per_day: int = 30  # For each person. Counted only online.
    questions_per_day_everyone: int = 120

    query_timeout_seconds: float = 5
    query_row_limit: int = 1000

    # The AI models. Change them here to try another one.
    gemini_model: str = "gemini-3.8-flash"
    gemini_backup_model: str = "gemini-3.5-flash-lite"
    groq_model: str = "openai/gpt-oss-120b"
    ai_timeout_seconds: float = 20
    ai_rest_minutes: float = 5  # A model that failed is skipped for this long.
    max_sql_attempts: int = 3

    gemini_api_key: Pasted = ""
    groq_api_key: Pasted = ""
    pinecone_api_key: Pasted = ""
    pinecone_timeout_seconds: float = 6

    @model_validator(mode="after")
    def check_online(self) -> "Settings":
        """A laptop never touches the online database, even when backend/.env holds its address."""
        at_host = any(os.environ.get(name) for name in ("TURSO_URL", "TURSO_DATABASE_URL"))
        self.online = self.online or self.vercel or at_host
        if not self.online:
            self.turso_url = self.turso_token = self.admin_email = self.admin_password = ""
        if self.online and not self.turso_url:
            raise ValueError("Add TURSO_URL and TURSO_TOKEN to the settings of the host.")
        return self


settings = Settings()
