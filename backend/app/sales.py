"""Sales numbers for Home, the map and the detail panel. Every query is fixed, no AI is used."""
import sqlite3
from contextlib import closing
from dataclasses import asdict, dataclass, replace
from functools import lru_cache
from threading import Lock

from app.datasets import DATASETS
from app.datasets.base import Dataset

LATEST_ORDERS = 6
MEASURES = """
ROUND(COALESCE(SUM(amount), 0), 2) AS revenue,
COUNT(DISTINCT order_id)           AS orders,
COALESCE(SUM(units), 0)            AS units,
COUNT(DISTINCT customer)           AS customers
"""


@dataclass(frozen=True)
class Filters:
    """What the employee picked. None means everything. The names are columns of `lines`."""

    year: int | None = None
    month: int | None = None
    category: str | None = None
    place: str | None = None
    product: str | None = None

    def without(self, name: str) -> "Filters":
        return replace(self, **{name: None})

    def where(self) -> tuple[str, dict]:
        picked = {name: value for name, value in asdict(self).items() if value is not None}
        return " AND ".join(["1", *(f"{name} = :{name}" for name in picked)]), picked


class SalesTable:
    """All sales of one database in one table in memory, so each filter answers at once."""

    def __init__(self, data: Dataset) -> None:
        rows = data.db.fetch_all(data.lines_sql)
        columns = list(rows[0])
        self._lock = Lock()  # One connection is shared by all requests.
        self._memory = sqlite3.connect(":memory:", check_same_thread=False)
        self._memory.row_factory = sqlite3.Row
        self._memory.execute(f"CREATE TABLE lines ({', '.join(columns)})")
        values = ", ".join(f":{name}" for name in columns)
        self._memory.executemany(f"INSERT INTO lines VALUES ({values})", rows)

    def fetch(self, sql: str, filters: Filters, group: str = "") -> list[dict]:
        where, values = filters.where()
        with self._lock, closing(self._memory.cursor()) as cursor:
            return [dict(row) for row in cursor.execute(sql.format(where=where, group=group), values)]

    def totals(self, filters: Filters) -> dict:
        return self.fetch(f"SELECT {MEASURES} FROM lines WHERE {{where}}", filters)[0]

    def grouped(self, group: str, filters: Filters) -> list[dict]:
        """Totals for each category, place or product, highest revenue first."""
        sql = f"SELECT {{group}} AS name, {MEASURES} FROM lines WHERE {{where}} GROUP BY 1 "
        return self.fetch(sql + "ORDER BY revenue DESC, 1", filters, group)

    def over_time(self, group: str, periods: range, filters: Filters) -> list[dict]:
        """Totals for every month or year. A period without sales is there with zeros."""
        found = {row["name"]: row for row in self.grouped(group, filters)}
        empty = {"revenue": 0, "orders": 0, "units": 0, "customers": 0}
        return [found.get(period, {"name": period, **empty}) for period in periods]


@lru_cache
def sales_table(key: str) -> SalesTable:
    return SalesTable(DATASETS[key])


@lru_cache(maxsize=500)
def summarise(key: str, filters: Filters) -> dict:
    """Everything a page shows for one choice. A list ignores its own filter, so the other
    names stay visible. The sample data never changes, so answers are kept."""
    data, table = DATASETS[key], sales_table(key)
    last_year = filters.year - 1 if filters.year and filters.year > data.first_year else None
    before = replace(filters, year=last_year) if last_year else None

    def series(picked: Filters) -> list[dict]:
        if picked.year:
            return table.over_time("month", range(1, 13), picked.without("month"))
        return table.over_time("year", data.years, picked)

    return {
        "totals": table.totals(filters),
        "previous_totals": table.totals(before) if before else None,
        "series": series(filters),
        "previous_series": series(before) if before else None,
        "categories": table.grouped("category", filters.without("category")),
        "previous_categories": table.grouped("category", before.without("category"))
        if before
        else [],
        "places": places(key, filters.without("place")),
        "products": _with_category(table, filters.without("product")),
        "busy_days": _busy_days(table, filters),
        "latest_orders": _latest_orders(table, filters),
    }


def places(key: str, filters: Filters) -> list[dict]:
    """Totals for each place, with its position on the map."""
    where_is = {row.pop("place"): row for row in DATASETS[key].db.fetch_all(DATASETS[key].places_sql)}
    rows = sales_table(key).grouped("place", filters)
    return [{**row, **where_is[row["name"]]} for row in rows]


@lru_cache
def places_by_month(key: str, year: int) -> list[list[dict]]:
    """The map of each month, for "Play the year"."""
    return [places(key, Filters(year=year, month=month)) for month in range(1, 13)]


def find_order(data: Dataset, order_id: int) -> dict | None:
    rows = data.db.fetch_all(data.order_sql, {"order_id": order_id})
    if not rows:
        return None
    return {**rows[0], "items": data.db.fetch_all(data.order_items_sql, {"order_id": order_id})}


def _with_category(table: SalesTable, filters: Filters) -> list[dict]:
    """Products with their category. An artist can have several genres: the first name is used."""
    sql = f"""
SELECT product AS name, MIN(category) AS category, {MEASURES}
FROM lines WHERE {{where}} GROUP BY product ORDER BY revenue DESC, product
"""
    return table.fetch(sql, filters)


def _busy_days(table: SalesTable, filters: Filters) -> list[dict]:
    """Orders for each weekday (0 is Sunday) and month."""
    sql = """
SELECT CAST(strftime('%w', day) AS INTEGER) AS weekday, month, COUNT(DISTINCT order_id) AS orders
FROM lines WHERE {where} GROUP BY 1, 2
"""
    return table.fetch(sql, filters.without("month"))


def _latest_orders(table: SalesTable, filters: Filters) -> list[dict]:
    """The newest orders that match. Their totals include every item of the order."""
    sql = f"""
SELECT order_id, day, customer, place, status, ROUND(SUM(amount), 2) AS total, SUM(units) AS units
FROM lines
WHERE order_id IN (
    SELECT order_id FROM lines WHERE {{where}}
    GROUP BY order_id ORDER BY MAX(day) DESC, order_id DESC LIMIT {LATEST_ORDERS}
)
GROUP BY order_id
ORDER BY day DESC, order_id DESC
"""
    return table.fetch(sql, filters)
