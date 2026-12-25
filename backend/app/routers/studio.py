"""Ready-made sales data for the chart page."""
from fastapi import APIRouter, HTTPException

from app.datasets import ChosenData
from app.deps import User
from app.results import describe

router = APIRouter(prefix="/api/studio", tags=["studio"])


@router.get("/sales/{group}")
def get_sales(group: str, data: ChosenData, user: User) -> dict:
    if group not in data.chart_sql:
        raise HTTPException(404, "This data cannot be grouped that way.")
    result = data.db.run_query(data.chart_sql[group])
    return {"title": f"Sales by {group}", **result, **describe(result, data.currency)}
