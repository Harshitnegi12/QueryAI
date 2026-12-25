"""QueryKart: a made-up Indian online shop. The data comes from scripts/make_shop.py."""
from app.config import settings
from app.datasets.base import Dataset, TopList

RULES = """\
The database is QueryKart, a made-up Indian online shop, in SQLite. Money is in rupees.
- Revenue and sales are money: SUM(orders.total), or SUM(order_items.unit_price * \
order_items.quantity) when split by product, brand or category.
- Leave out cancelled orders (orders.status = 'Cancelled') from revenue, sales, units sold and \
order counts, unless the question is about cancelled orders.
- Returned items still count in revenue. Money given back is returns.refund_amount.
- The city and state of a sale are those of the customer (customers.city_id).
- Dates are text like '2025-03-15'. Orders run from 2023-01-01 to 2025-12-31.
- An order is late when deliveries.delivered_on is more than 5 days after orders.order_date."""

SOLD = "orders.status <> 'Cancelled' AND (:year IS NULL OR strftime('%Y', order_date) = :year)"
ITEM_REVENUE = "SUM(order_items.unit_price * order_items.quantity)"
ITEMS = """
FROM order_items
JOIN orders     USING (order_id)
JOIN products   USING (product_id)
JOIN categories USING (category_id)
"""
CUSTOMER_CITY = """
FROM orders
JOIN customers USING (customer_id)
JOIN cities    USING (city_id)
"""


def _chart(label: str, name: str, source: str, revenue: str, units: str) -> str:
    return f"""
SELECT {label} AS {name}, {revenue} AS revenue, {units}
{source}
WHERE orders.status <> 'Cancelled'
GROUP BY {name}
ORDER BY {"year" if name == "year" else f"revenue DESC, {name}"}
"""


UNITS = "SUM(order_items.quantity) AS units_sold"
ORDERS = "COUNT(*) AS orders"

SHOP = Dataset(
    key="shop",
    path=settings.shop_path,
    currency="INR",
    rules=RULES,
    first_year=2023,
    last_year=2025,
    totals_sql=f"""
SELECT SUM(total)                  AS revenue,
       COUNT(*)                    AS orders,
       COUNT(DISTINCT customer_id) AS customers,
       (SELECT SUM(quantity) FROM order_items JOIN orders USING (order_id) WHERE {SOLD})
                                   AS units_sold
FROM orders
WHERE {SOLD}
""",
    trend_sql=f"""
SELECT strftime(CASE WHEN :year IS NULL THEN '%Y' ELSE '%Y-%m' END, order_date) AS period,
       SUM(total) AS revenue
FROM orders
WHERE {SOLD}
GROUP BY period
ORDER BY period
""",
    top_lists=(
        TopList(
            "Top products",
            f"SELECT products.name AS name, {ITEM_REVENUE} AS revenue {ITEMS} WHERE {SOLD} "
            "GROUP BY product_id ORDER BY revenue DESC, products.name LIMIT 5",
        ),
        TopList(
            "Revenue by category",
            f"SELECT categories.name AS name, {ITEM_REVENUE} AS revenue {ITEMS} WHERE {SOLD} "
            "GROUP BY category_id ORDER BY revenue DESC, categories.name LIMIT 6",
        ),
    ),
    places_sql=f"""
SELECT cities.name AS place, state AS area, latitude, longitude,
       SUM(total) AS revenue, COUNT(*) AS orders, COUNT(DISTINCT customer_id) AS customers
{CUSTOMER_CITY}
WHERE {SOLD}
GROUP BY city_id
ORDER BY revenue DESC, place
""",
    chart_sql={
        "category": _chart("categories.name", "category", ITEMS, ITEM_REVENUE, UNITS),
        "brand": _chart("products.brand", "brand", ITEMS, ITEM_REVENUE, UNITS),
        "city": _chart("cities.name", "city", CUSTOMER_CITY, "SUM(total)", ORDERS),
        "year": _chart("strftime('%Y', order_date)", "year", "FROM orders", "SUM(total)", ORDERS),
    },
)
