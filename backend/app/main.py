"""QueryAI backend. Run from the backend folder: uvicorn app.main:app --reload"""
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.db.app_db import create_tables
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


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    create_tables()
    yield


app = FastAPI(title="QueryAI", lifespan=lifespan)

for module in (auth, access, employees, activity, explorer, dashboard, chat, history, studio, reports):
    app.include_router(module.router)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}
