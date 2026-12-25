"""Numbers for the Home page, the map and the detail panel."""
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from app import sales
from app.datasets import ChosenData
from app.deps import User

router = APIRouter(prefix="/api", tags=["dashboard"])

Month = Annotated[int | None, Query(ge=1, le=12)]
Name = Annotated[str | None, Query(max_length=200)]


def _check_year(data: ChosenData, year: int | None) -> None:
    if year is not None and year not in data.years:
        raise HTTPException(422, f"Pick a year from {data.first_year} to {data.last_year}.")


@router.get("/dashboard")
def get_dashboard(
    data: ChosenData,
    user: User,
    year: int | None = None,
    month: Month = None,
    category: Name = None,
    place: Name = None,
    product: Name = None,
) -> dict:
    _check_year(data, year)
    return sales.summarise(data.key, sales.Filters(year, month, category, place, product))


@router.get("/orders/{order_id}")
def get_order(order_id: int, data: ChosenData, user: User) -> dict:
    order = sales.find_order(data, order_id)
    if order is None:
        raise HTTPException(404, "Order not found.")
    return order


@router.get("/maps/places")
def get_places(
    data: ChosenData, user: User, year: int | None = None, month: Month = None
) -> list[dict]:
    _check_year(data, year)
    return sales.places(data.key, sales.Filters(year=year, month=month))


@router.get("/maps/months/{year}")
def get_places_by_month(year: int, data: ChosenData, user: User) -> list[list[dict]]:
    _check_year(data, year)
    return sales.places_by_month(data.key, year)
