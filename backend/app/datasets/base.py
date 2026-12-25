"""What the app has to know about one database."""
from dataclasses import dataclass
from pathlib import Path

from app.db.business import BusinessDb


@dataclass(frozen=True)
class PlanSql:
    """The pieces of SQL that app/plans.py puts together. Keys are the names used in a plan."""

    source: tuple[str, ...]  # FROM and the joins that every query needs.
    joins: dict[str, tuple[str, ...]]  # Extra joins for a product, category or place.
    groups: dict[str, str]  # product, category, place, month
    measures: dict[str, str]  # revenue, orders, units
    year: str
    always: str = ""  # A filter that every query has.


@dataclass(frozen=True)
class Dataset:
    key: str
    path: Path
    currency: str  # INR or USD
    tables: dict[str, str]  # What each table holds. Pinecone finds tables by this text.
    rules: str  # Facts the AI needs, such as what counts as revenue.
    first_year: int
    last_year: int
    # One row for each thing sold: order_id, day, year, month, customer, category, place, product,
    # status, amount, units. Every total in app/sales.py is counted from these rows.
    lines_sql: str
    # One order, by :order_id. Both return the columns that the order panel shows.
    order_sql: str  # order_id, day, customer, place, status, paid_by, total
    order_items_sql: str  # name, product, units, price
    places_sql: str  # place, area, latitude, longitude
    chart_sql: dict[str, str]  # Ready-made data for the chart page, by group.
    words: dict[str, tuple[str, str]]  # One and many, for product, category, place and orders.
    units: str
    plan: PlanSql

    @property
    def db(self) -> BusinessDb:
        return BusinessDb(self.path)

    @property
    def years(self) -> range:
        return range(self.first_year, self.last_year + 1)
