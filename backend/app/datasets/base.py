"""What the app has to know about one database."""
from dataclasses import dataclass
from pathlib import Path

from app.db.business import BusinessDb


@dataclass(frozen=True)
class TopList:
    """One "most revenue" list on the Home page. The query returns name and revenue."""

    title: str
    sql: str


@dataclass(frozen=True)
class Dataset:
    key: str
    path: Path
    currency: str  # INR or USD
    rules: str  # Facts the AI needs, such as what counts as revenue.
    first_year: int
    last_year: int
    # Every query below may use :year, which is NULL for all years.
    totals_sql: str  # One row. Column names become the labels on the page.
    trend_sql: str  # period, revenue
    top_lists: tuple[TopList, TopList]
    places_sql: str  # place, area, latitude, longitude, revenue, orders, customers
    chart_sql: dict[str, str]  # Ready-made data for the chart page, by group.

    @property
    def db(self) -> BusinessDb:
        return BusinessDb(self.path)
