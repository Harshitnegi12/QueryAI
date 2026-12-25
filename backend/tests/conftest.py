import os
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

# The numbers in the tests come from the original Chinook. test_music.py checks the app's own file.
os.environ["CHINOOK_PATH"] = str(Path(__file__).parents[1] / "data" / "chinook.sqlite")

from app.config import settings
from app.db import turso
from app.db.app_db import open_db
from app.employees import NewEmployee, create_employee
from app.main import app
from tests.fake_turso import FakeTurso

PASSWORD = "test-password-1"


@pytest.fixture(autouse=True)
def app_database(tmp_path, monkeypatch):
    """Every test has its own empty app database, so real data is never touched.

    With TEST_TURSO=1 the same tests run on the online database code instead.
    """
    monkeypatch.setattr(settings, "app_db_path", tmp_path / "app.sqlite")
    for secret in ("turso_url", "admin_email", "admin_password", "pinecone_api_key"):
        monkeypatch.setattr(settings, secret, "")
    if os.environ.get("TEST_TURSO"):
        use_fake_turso(tmp_path / "app.sqlite", monkeypatch)


def use_fake_turso(path, monkeypatch) -> FakeTurso:
    fake = FakeTurso(path)
    monkeypatch.setattr(turso, "_http", httpx.Client(transport=httpx.MockTransport(fake.handle)))
    monkeypatch.setattr(settings, "turso_url", "libsql://test.turso.io")
    monkeypatch.setattr(settings, "turso_token", "test-token")
    return fake


@pytest.fixture
def client(app_database):
    # Most tests use Chinook, because its numbers are well known. test_shop.py uses the shop.
    with TestClient(app, headers={"X-Dataset": "chinook"}) as test_client:
        with open_db() as db:
            for role in ("admin", "employee"):
                create_employee(
                    db,
                    NewEmployee(
                        name=f"Test {role}",
                        email=f"{role}@example.com",
                        employee_code=role.upper(),
                        password=PASSWORD,
                        role=role,
                    ),
                )
        yield test_client


@pytest.fixture
def login(client):
    def _login(role: str, password: str = PASSWORD):
        return client.post(
            "/api/auth/login", json={"email": f"{role}@example.com", "password": password}
        )

    return _login
