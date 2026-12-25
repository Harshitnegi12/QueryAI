"""QueryAI backend. Run from the backend folder: uvicorn app.main:app --reload"""
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.config import settings
from app.db.app_db import create_tables, open_db
from app.deps import Database
from app.owner import apply_owner_settings
from app.routers import (
    access,
    activity,
    auth,
    chat,
    dashboard,
    employees,
    explorer,
    history,
    reports,
    studio,
)
from app.website import add_website


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    create_tables()
    with open_db() as db:
        apply_owner_settings(db)
    yield


# The page that lists all API routes is only for the laptop.
hidden = {"docs_url": None, "redoc_url": None, "openapi_url": None} if settings.online else {}
app = FastAPI(title="QueryAI", lifespan=lifespan, **hidden)

for module in (auth, access, employees, activity, explorer, dashboard, chat, history, studio, reports):
    app.include_router(module.router)


@app.get("/api/health")
def health(db: Database) -> dict:
    """Also shows whether the database answers and an admin can log in."""
    admin = db.execute("SELECT 1 FROM employees WHERE role = 'admin' AND is_active = 1").fetchone()
    return {"status": "ok", "has_admin": admin is not None}


add_website(app)
