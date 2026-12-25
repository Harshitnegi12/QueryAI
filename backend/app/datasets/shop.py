"""An Indian online shopping store. The sample data comes from scripts/make_shop.py."""
from app.config import settings
from app.datasets.base import Dataset, PlanSql

RULES = """\
The database is an Indian online shopping store, in SQLite. Money is in rupees.
- Revenue and sales are money: SUM(orders.total), or SUM(order_items.unit_price * \
order_items.quantity) when split by product or category.
- Leave out cancelled orders (orders.status = 'Cancelled') from revenue, sales, units sold and \
order counts, unless the question is about cancelled orders.
- Returned items still count in revenue. Money given back is returns.refund_amount.
- The city and state of a sale are those of the customer (customers.city_id).
- Dates are text like '2025-03-15'. Orders run from 2023-01-01 to 2025-12-31.
- An order is late when deliveries.delivered_on is more than 5 days after orders.order_date."""

TABLES = {
    "categories": "Groups of products, such as Mobiles and Fashion.",
    "products": "Everything on sale, with name and price in rupees.",
    "order_items": "Each product in an order, with price and quantity. Units sold.",
    "orders": "Each order, with date, status and total. Revenue and sales over time.",
    "customers": "People who shop here, and the city they live in.",
    "cities": "Cities and states where customers live.",
    "payments": "How each order was paid, such as UPI, card or cash on delivery.",
    "deliveries": "When each order was shipped and delivered. Late deliveries.",
    "returns": "Items sent back, with the reason and the refund.",
    "reviews": "Star ratings from customers, 1 to 5.",
}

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
PAYMENTS = "FROM orders JOIN payments USING (order_id)"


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
    tables=TABLES,
    rules=RULES,
    first_year=2023,
    last_year=2025,
    lines_sql=f"""
SELECT order_id, order_date AS day,
       CAST(strftime('%Y', order_date) AS INTEGER) AS year,
       CAST(strftime('%m', order_date) AS INTEGER) AS month,
       customers.name AS customer, categories.name AS category, cities.name AS place,
       products.name AS product, status,
       order_items.unit_price * order_items.quantity AS amount, order_items.quantity AS units
{ITEMS}
JOIN customers  USING (customer_id)
JOIN cities     USING (city_id)
WHERE status <> 'Cancelled'
""",
    order_sql=f"""
SELECT order_id, order_date AS day, customers.name AS customer, cities.name AS place,
       orders.status, payments.method AS paid_by, total
{CUSTOMER_CITY}
JOIN payments USING (order_id)
WHERE order_id = :order_id
""",
    order_items_sql="""
SELECT name, name AS product, quantity AS units, unit_price AS price
FROM order_items JOIN products USING (product_id)
WHERE order_id = :order_id
ORDER BY unit_price * quantity DESC, name
""",
    places_sql="SELECT name AS place, state AS area, latitude, longitude FROM cities",
    chart_sql={
        "category": _chart("categories.name", "category", ITEMS, ITEM_REVENUE, UNITS),
        "city": _chart("cities.name", "city", CUSTOMER_CITY, "SUM(total)", ORDERS),
        "payment": _chart("payments.method", "payment", PAYMENTS, "SUM(total)", ORDERS),
        "year": _chart("strftime('%Y', order_date)", "year", "FROM orders", "SUM(total)", ORDERS),
    },
    words={
        "product": ("product", "products"),
        "category": ("category", "categories"),
        "place": ("city", "cities"),
        "orders": ("order", "orders"),
    },
    units="units sold",
    plan=PlanSql(
        source=("FROM orders o", "JOIN order_items oi USING (order_id)"),
        joins={
            "product": ("JOIN products p USING (product_id)",),
            "category": (
                "JOIN products p USING (product_id)",
                "JOIN categories c USING (category_id)",
            ),
            "place": (
                "JOIN customers cu USING (customer_id)",
                "JOIN cities ci USING (city_id)",
            ),
        },
        groups={
            "product": "p.name",
            "category": "c.name",
            "place": "ci.name",
            "month": "strftime('%m', o.order_date)",
        },
        measures={
            "revenue": "SUM(oi.unit_price * oi.quantity)",
            "orders": "COUNT(DISTINCT o.order_id)",
            "units": "SUM(oi.quantity)",
        },
        year="strftime('%Y', o.order_date)",
        always="o.status <> 'Cancelled'",
    ),
)
