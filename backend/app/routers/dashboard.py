"""Numbers for the Home page and the map. Every query is fixed, no AI is used."""
from fastapi import APIRouter, HTTPException

from app.datasets import ChosenData
from app.datasets.base import Dataset
from app.deps import User

router = APIRouter(prefix="/api", tags=["dashboard"])


def _run(data: Dataset, sql: str, year: int | None) -> list[dict]:
    return data.db.fetch_all(sql, {"year": str(year) if year else None})


@router.get("/dashboard")
def get_dashboard(data: ChosenData, user: User, year: int | None = None) -> dict:
    if year is not None and not data.first_year <= year <= data.last_year:
        raise HTTPException(422, f"Pick a year from {data.first_year} to {data.last_year}.")
    has_previous = year is not None and year > data.first_year
    return {
        "year": year,
        "totals": _run(data, data.totals_sql, year)[0],
        "previous_totals": _run(data, data.totals_sql, year - 1)[0] if has_previous else None,
        "trend": _run(data, data.trend_sql, year),
        "top_lists": [
            {"title": top.title, "rows": _run(data, top.sql, year)} for top in data.top_lists
        ],
        "places": _run(data, data.places_sql, year),
    }


@router.get("/maps/places")
def get_places(data: ChosenData, user: User) -> list[dict]:
    return _run(data, data.places_sql, None)
