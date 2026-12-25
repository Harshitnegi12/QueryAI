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
    cookie_secure: bool = False  # Set to true when the app runs on HTTPS.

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


settings = Settings()
