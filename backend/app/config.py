"""All settings live here. Secrets are read from backend/.env."""
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    shop_path: Path = BACKEND_DIR / "data" / "shop.sqlite"
    chinook_path: Path = BACKEND_DIR / "data" / "chinook.sqlite"
    app_db_path: Path = BACKEND_DIR / "data" / "app.sqlite"

    session_hours: int = 12
    idle_minutes: int = 15
    max_failed_logins: int = 5
    lockout_minutes: int = 15
    max_waiting_requests: int = 30  # People waiting for approval at the same time.
    max_requests_per_ip: int = 3
    max_failed_logins_per_ip: int = 20

    # Set by the host, see render.yaml. On a laptop these stay as they are.
    online: bool = False  # Safer cookies, no API page, and visitors come through a proxy.
    website_path: Path = BACKEND_DIR.parent / "frontend" / "dist"
    turso_url: str = ""
    turso_token: str = ""
    admin_name: str = "Admin"  # The first admin. Made once, when there is no admin yet.
    admin_email: str = ""
    admin_password: str = ""
    questions_per_day: int = 0  # For each person. 0 means no limit.
    questions_per_day_everyone: int = 0

    query_timeout_seconds: float = 5
    query_row_limit: int = 1000

    # The AI models. Change them here to try another one.
    gemini_model: str = "gemini-3.8-flash"
    gemini_backup_model: str = "gemini-3.5-flash-lite"
    groq_model: str = "openai/gpt-oss-120b"
    ai_timeout_seconds: float = 20
    ai_rest_minutes: float = 5  # A model that failed is skipped for this long.
    max_sql_attempts: int = 3

    gemini_api_key: str = ""
    groq_api_key: str = ""
    pinecone_api_key: str = ""
    pinecone_timeout_seconds: float = 6


settings = Settings()
