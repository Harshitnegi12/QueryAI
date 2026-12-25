"""Makes data/shop.sqlite: three years of sample orders for QueryKart, a made-up Indian shop.

Run from the backend folder: python -m scripts.make_shop
The random numbers start from a fixed seed, so every run gives the same data.
"""
import random
import sqlite3
from datetime import date, timedelta

from app.config import settings

SEED = 2026
FIRST_DAY, LAST_DAY = date(2023, 1, 1), date(2025, 12, 31)
CUSTOMERS = 700
UNSOLD_PRODUCTS = 6

SCHEMA = """
CREATE TABLE categories (
    category_id INTEGER PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE
);
CREATE TABLE products (
    product_id  INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    brand       TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES categories (category_id),
    price       REAL NOT NULL
);
CREATE TABLE cities (
    city_id   INTEGER PRIMARY KEY,
    name      TEXT NOT NULL UNIQUE,
    state     TEXT NOT NULL,
    latitude  REAL NOT NULL,
    longitude REAL NOT NULL
);
CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    city_id     INTEGER NOT NULL REFERENCES cities (city_id),
    joined_on   TEXT NOT NULL
);
CREATE TABLE orders (
    order_id    INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers (customer_id),
    order_date  TEXT NOT NULL,
    status      TEXT NOT NULL CHECK (status IN ('Delivered', 'Shipped', 'Cancelled')),
    total       REAL NOT NULL
);
CREATE TABLE order_items (
    order_item_id INTEGER PRIMARY KEY,
    order_id      INTEGER NOT NULL REFERENCES orders (order_id),
    product_id    INTEGER NOT NULL REFERENCES products (product_id),
    quantity      INTEGER NOT NULL,
    unit_price    REAL NOT NULL
);
CREATE TABLE payments (
    payment_id INTEGER PRIMARY KEY,
    order_id   INTEGER NOT NULL UNIQUE REFERENCES orders (order_id),
    method     TEXT NOT NULL CHECK (method IN ('UPI', 'Card', 'Cash on delivery', 'Net banking')),
    status     TEXT NOT NULL CHECK (status IN ('Paid', 'Refunded', 'Not paid')),
    amount     REAL NOT NULL
);
CREATE TABLE deliveries (
    delivery_id  INTEGER PRIMARY KEY,
    order_id     INTEGER NOT NULL UNIQUE REFERENCES orders (order_id),
    shipped_on   TEXT NOT NULL,
    delivered_on TEXT
);
CREATE TABLE returns (
    return_id     INTEGER PRIMARY KEY,
    order_item_id INTEGER NOT NULL UNIQUE REFERENCES order_items (order_item_id),
    returned_on   TEXT NOT NULL,
    reason        TEXT NOT NULL,
    refund_amount REAL NOT NULL
);
CREATE TABLE reviews (
    review_id   INTEGER PRIMARY KEY,
    product_id  INTEGER NOT NULL REFERENCES products (product_id),
    customer_id INTEGER NOT NULL REFERENCES customers (customer_id),
    rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    reviewed_on TEXT NOT NULL
);
CREATE INDEX idx_orders_customer ON orders (customer_id);
CREATE INDEX idx_orders_date ON orders (order_date);
CREATE INDEX idx_items_order ON order_items (order_id);
CREATE INDEX idx_items_product ON order_items (product_id);
"""

# Category: how often it is bought, its made-up brands, and its products with prices in rupees.
CATALOGUE = {
    "Mobiles": (9, ["Zentel", "Orbo"], {
        "Zentel A1 64 GB": 8999, "Zentel A5 128 GB": 13999, "Zentel Pro 256 GB": 32999,
        "Zentel Fold 512 GB": 89999, "Orbo Lite 64 GB": 7499, "Orbo Note 128 GB": 16999,
        "Orbo Max 256 GB": 24999, "Orbo Keypad Phone": 1499,
    }),
    "Electronics": (12, ["Sonari", "Voltic"], {
        "Sonari Wireless Earbuds": 1799, "Sonari Headphones": 2999, "Sonari Party Speaker": 5499,
        "Sonari Soundbar": 7999, "Voltic Power Bank 20000 mAh": 1499, "Voltic Fast Charger": 699,
        "Voltic USB-C Cable": 249, "Voltic Smart Watch": 2499, "Voltic Laptop 14 inch": 45999,
        "Voltic Tablet 10 inch": 17999, "Sonari Smart TV 43 inch": 26999, "Voltic Webcam": 1899,
    }),
    "Fashion": (18, ["Rangrez", "Urbanaut"], {
        "Rangrez Cotton Kurta": 899, "Rangrez Silk Saree": 3499, "Rangrez Kurta Set": 1899,
        "Rangrez Nehru Jacket": 1699, "Rangrez Dupatta": 499, "Urbanaut T-Shirt": 499,
        "Urbanaut Jeans": 1499, "Urbanaut Formal Shirt": 1199, "Urbanaut Hoodie": 1599,
        "Urbanaut Winter Jacket": 2999, "Urbanaut Track Pants": 799, "Urbanaut Socks, 5 pairs": 349,
    }),
    "Footwear": (9, ["Chaal", "Stridewell"], {
        "Chaal Kolhapuri Sandals": 799, "Chaal Jutti": 999, "Chaal Flip Flops": 299,
        "Chaal School Shoes": 899, "Stridewell Running Shoes": 2499, "Stridewell Sneakers": 1999,
        "Stridewell Leather Shoes": 2999, "Stridewell Walking Shoes": 1699,
    }),
    "Home and Kitchen": (14, ["Rasoi Co", "Gharelu"], {
        "Rasoi Co Pressure Cooker 5 L": 1899, "Rasoi Co Mixer Grinder": 3299,
        "Rasoi Co Non-stick Tawa": 749, "Rasoi Co Steel Dinner Set": 2199,
        "Rasoi Co Water Bottle 1 L": 399, "Rasoi Co Lunch Box": 549,
        "Gharelu Bedsheet, Double": 899, "Gharelu Pillow Pair": 699, "Gharelu Curtains": 1099,
        "Gharelu LED Bulb, Pack of 4": 399, "Gharelu Wall Clock": 599, "Gharelu Doormat": 299,
    }),
    "Appliances": (5, ["Thandak", "Gharelu"], {
        "Thandak Air Cooler 40 L": 7499, "Thandak AC 1.5 Ton": 36999, "Thandak Ceiling Fan": 1799,
        "Thandak Fridge 240 L": 23999, "Gharelu Washing Machine 7 kg": 16999,
        "Gharelu Room Heater": 1999, "Gharelu Water Geyser 15 L": 6499, "Gharelu Steam Iron": 1299,
    }),
    "Beauty": (10, ["Nikhar", "Kesha"], {
        "Nikhar Face Wash": 249, "Nikhar Sunscreen SPF 50": 449, "Nikhar Moisturiser": 349,
        "Nikhar Lipstick": 399, "Nikhar Kajal": 199, "Kesha Hair Oil": 299, "Kesha Shampoo": 379,
        "Kesha Hair Dryer": 1199, "Kesha Beard Trimmer": 1399, "Kesha Perfume": 899,
    }),
    "Grocery": (13, ["Annapurna Mills", "Chaiwala"], {
        "Annapurna Mills Basmati Rice 5 kg": 649, "Annapurna Mills Atta 10 kg": 479,
        "Annapurna Mills Toor Dal 2 kg": 329, "Annapurna Mills Mustard Oil 1 L": 189,
        "Annapurna Mills Dry Fruits 500 g": 799, "Annapurna Mills Masala Box": 449,
        "Chaiwala Assam Tea 1 kg": 499, "Chaiwala Filter Coffee 500 g": 399,
        "Chaiwala Green Tea": 299, "Chaiwala Biscuits Pack": 149,
    }),
    "Books": (6, ["Panna Press"], {
        "Panna Press Python for Beginners": 499, "Panna Press SQL in 30 Days": 449,
        "Panna Press Hindi Short Stories": 249, "Panna Press Indian History": 599,
        "Panna Press UPSC Guide": 899, "Panna Press Cook Book": 399,
        "Panna Press Children's Tales": 299, "Panna Press Diary 2025": 349,
    }),
    "Sports and Toys": (7, ["Maidan", "Khilona"], {
        "Maidan Cricket Bat": 1799, "Maidan Tennis Ball, Pack of 6": 349,
        "Maidan Badminton Set": 999, "Maidan Football": 799, "Maidan Yoga Mat": 699,
        "Maidan Dumbbells 10 kg": 1599, "Khilona Building Blocks": 899,
        "Khilona Remote Car": 1299, "Khilona Ludo and Carrom": 1099, "Khilona Soft Teddy": 599,
    }),
}

# These sell more in some months: product word, months, and how many times more.
SEASONS = [
    (("Cooler", "AC 1.5", "Ceiling Fan", "Sunscreen"), (3, 4, 5, 6), 5),
    (("Heater", "Geyser", "Winter Jacket", "Hoodie", "Moisturiser"), (11, 12, 1), 5),
    (("Saree", "Kurta", "Jutti", "Dry Fruits", "Nehru Jacket"), (10, 11), 3),
    (("School Shoes", "Lunch Box", "Water Bottle"), (4, 6), 3),
]

# Orders placed in each month. Festive sales come in October and November.
MONTH_WEIGHTS = [0.95, 0.8, 0.95, 0.9, 0.95, 0.85, 0.95, 1.15, 1.1, 1.75, 1.45, 1.1]
YEAR_WEIGHTS = {2023: 1.0, 2024: 1.35, 2025: 1.75}
BASE_ORDERS_PER_DAY = 3.4

# City, state, latitude, longitude, and its share of customers.
CITIES = [
    ("Mumbai", "Maharashtra", 19.076, 72.878, 12), ("Delhi", "Delhi", 28.614, 77.209, 12),
    ("Bengaluru", "Karnataka", 12.972, 77.595, 11), ("Hyderabad", "Telangana", 17.385, 78.487, 8),
    ("Chennai", "Tamil Nadu", 13.083, 80.271, 7), ("Kolkata", "West Bengal", 22.573, 88.364, 7),
    ("Pune", "Maharashtra", 18.520, 73.857, 6), ("Ahmedabad", "Gujarat", 23.023, 72.571, 5),
    ("Jaipur", "Rajasthan", 26.912, 75.787, 4), ("Lucknow", "Uttar Pradesh", 26.847, 80.946, 4),
    ("Noida", "Uttar Pradesh", 28.535, 77.391, 4), ("Gurugram", "Haryana", 28.459, 77.027, 4),
    ("Surat", "Gujarat", 21.170, 72.831, 3), ("Indore", "Madhya Pradesh", 22.720, 75.858, 3),
    ("Nagpur", "Maharashtra", 21.146, 79.088, 2), ("Kochi", "Kerala", 9.931, 76.267, 3),
    ("Chandigarh", "Chandigarh", 30.733, 76.779, 2), ("Patna", "Bihar", 25.594, 85.138, 2),
    ("Bhopal", "Madhya Pradesh", 23.260, 77.413, 2), ("Dehradun", "Uttarakhand", 30.317, 78.032, 2),
    ("Guwahati", "Assam", 26.145, 91.736, 1.5), ("Bhubaneswar", "Odisha", 20.296, 85.825, 1.5),
    ("Visakhapatnam", "Andhra Pradesh", 17.687, 83.218, 1.5), ("Ranchi", "Jharkhand", 23.344, 85.310, 1),
    ("Amritsar", "Punjab", 31.634, 74.872, 1), ("Raipur", "Chhattisgarh", 21.251, 81.630, 1),
    ("Panaji", "Goa", 15.491, 73.828, 0.7), ("Shimla", "Himachal Pradesh", 31.105, 77.173, 0.6),
]
BIG_CITIES = 7  # The first cities in the list get their parcels sooner.

FIRST_NAMES = (
    "Aarav Aditi Akash Ananya Arjun Bhavna Chetan Deepa Dev Divya Esha Farhan Gaurav Gurpreet "
    "Harini Imran Isha Jatin Kabir Kavya Kiran Lakshmi Manish Meera Mohit Nandini Neha Nikhil "
    "Pooja Pranav Priya Rahul Ritu Rohan Sana Sandeep Simran Sneha Suresh Tanvi Tara Varun Vikram "
    "Yash Zoya"
).split()
LAST_NAMES = (
    "Agarwal Ahmed Banerjee Bhatt Chauhan Das Desai Fernandes Ghosh Gupta Iyer Jain Joshi Kapoor "
    "Kaur Khan Kulkarni Kumar Mehta Menon Mishra Naidu Nair Patel Pillai Rao Reddy Saxena Sharma "
    "Singh Thomas Verma Yadav"
).split()

PAYMENT_METHODS = {"UPI": 48, "Card": 22, "Cash on delivery": 23, "Net banking": 7}
RETURN_REASONS = {"Wrong size": 34, "Damaged": 21, "Not as described": 20, "Changed my mind": 25}
RETURN_RATES = {"Fashion": 0.13, "Footwear": 0.11, "Mobiles": 0.05, "Electronics": 0.05}


def pick(rng: random.Random, weights: dict) -> str:
    return rng.choices(list(weights), list(weights.values()))[0]


def add_products(db: sqlite3.Connection) -> list[dict]:
    products = []
    for category_id, (category, (weight, brands, items)) in enumerate(CATALOGUE.items(), start=1):
        db.execute("INSERT INTO categories VALUES (?, ?)", (category_id, category))
        for name, price in items.items():
            brand = next(brand for brand in brands if name.startswith(brand))
            product = {
                "id": len(products) + 1,
                "name": name,
                "category": category,
                "price": price,
                # Cheaper products in a category are bought more often.
                "weight": weight / len(items) * (1000 / price) ** 0.45,
            }
            products.append(product)
            db.execute(
                "INSERT INTO products VALUES (?, ?, ?, ?, ?)",
                (product["id"], name, brand, category_id, price),
            )
    return products


def add_customers(db: sqlite3.Connection, rng: random.Random) -> list[dict]:
    db.executemany(
        "INSERT INTO cities VALUES (?, ?, ?, ?, ?)",
        [(number, *city[:4]) for number, city in enumerate(CITIES, start=1)],
    )
    names = [f"{first} {last}" for first in FIRST_NAMES for last in LAST_NAMES]
    shares = [city[4] for city in CITIES]
    days = (LAST_DAY - FIRST_DAY).days
    customers = []
    for number, name in enumerate(rng.sample(names, CUSTOMERS), start=1):
        city_id = rng.choices(range(1, len(CITIES) + 1), shares)[0]
        # A third were customers from the start. The rest joined over the years.
        joined = FIRST_DAY + timedelta(days=max(0, int(rng.uniform(-0.5, 1) * days)))
        customers.append(
            {"id": number, "city_id": city_id, "joined": joined, "weight": rng.lognormvariate(0, 0.7)}
        )
        db.execute(
            "INSERT INTO customers VALUES (?, ?, ?, ?)", (number, name, city_id, joined.isoformat())
        )
    return customers


def product_weights(products: list[dict], month: int, year: int) -> list[float]:
    weights = []
    for product in products:
        weight = product["weight"]
        for words, months, factor in SEASONS:
            if month in months and any(word in product["name"] for word in words):
                weight *= factor
        # Electronics grow faster than the other categories.
        if product["category"] in ("Electronics", "Mobiles"):
            weight *= 1 + 0.15 * (year - 2023)
        weights.append(weight)
    return weights


def add_orders(
    db: sqlite3.Connection, rng: random.Random, products: list[dict], customers: list[dict]
) -> None:
    unsold = {product["id"] for product in rng.sample(products, UNSOLD_PRODUCTS)}
    sold = [product for product in products if product["id"] not in unsold]
    # A few customers sign up and never order.
    buyers = [customer for customer in customers if rng.random() > 0.04]

    day = FIRST_DAY
    while day <= LAST_DAY:
        active = [customer for customer in buyers if customer["joined"] <= day]
        weights = [customer["weight"] for customer in active]
        by_product = product_weights(sold, day.month, day.year)
        expected = BASE_ORDERS_PER_DAY * YEAR_WEIGHTS[day.year] * MONTH_WEIGHTS[day.month - 1]
        for _ in range(int(expected * rng.uniform(0.6, 1.4) + rng.random())):
            add_order(db, rng, day, rng.choices(active, weights)[0], sold, by_product)
        day += timedelta(days=1)


def add_order(
    db: sqlite3.Connection,
    rng: random.Random,
    day: date,
    customer: dict,
    products: list[dict],
    weights: list[float],
) -> None:
    size = rng.choices([1, 2, 3, 4], [50, 28, 15, 7])[0]
    chosen = {product["id"]: product for product in rng.choices(products, weights, k=size)}
    items = []
    for product in chosen.values():
        quantity = 1 if product["price"] > 3000 else rng.choices([1, 2, 3], [78, 17, 5])[0]
        # Prices were a little lower in earlier years, and drop in the festive sale.
        price = product["price"] * (1 - 0.04 * (2025 - day.year))
        if day.month in (10, 11):
            price *= 0.9
        items.append((product, quantity, float(round(price))))
    total = sum(quantity * price for _, quantity, price in items)

    shipped = day + timedelta(days=rng.choice([0, 1, 1, 2]))
    wait = rng.randint(1, 4) if customer["city_id"] <= BIG_CITIES else rng.randint(2, 7)
    delivered = shipped + timedelta(days=wait)
    if rng.random() < 0.07:
        status = "Cancelled"
    else:
        status = "Delivered" if delivered <= LAST_DAY else "Shipped"

    order_id = db.execute(
        "INSERT INTO orders (customer_id, order_date, status, total) VALUES (?, ?, ?, ?)",
        (customer["id"], day.isoformat(), status, total),
    ).lastrowid
    add_payment(db, rng, order_id, status, total)
    if status != "Cancelled":
        db.execute(
            "INSERT INTO deliveries (order_id, shipped_on, delivered_on) VALUES (?, ?, ?)",
            (
                order_id,
                min(shipped, LAST_DAY).isoformat(),
                delivered.isoformat() if status == "Delivered" else None,
            ),
        )
    for product, quantity, price in items:
        item_id = db.execute(
            "INSERT INTO order_items (order_id, product_id, quantity, unit_price) "
            "VALUES (?, ?, ?, ?)",
            (order_id, product["id"], quantity, price),
        ).lastrowid
        if status == "Delivered":
            add_return_or_review(
                db, rng, item_id, product, customer["id"], delivered, quantity * price
            )


def add_payment(
    db: sqlite3.Connection, rng: random.Random, order_id: int, status: str, total: float
) -> None:
    method = pick(rng, PAYMENT_METHODS)
    is_cash = method == "Cash on delivery"
    if status == "Cancelled":
        payment_status = "Not paid" if is_cash else "Refunded"
    else:
        payment_status = "Not paid" if is_cash and status == "Shipped" else "Paid"
    db.execute(
        "INSERT INTO payments (order_id, method, status, amount) VALUES (?, ?, ?, ?)",
        (order_id, method, payment_status, total),
    )


def add_return_or_review(
    db: sqlite3.Connection,
    rng: random.Random,
    item_id: int,
    product: dict,
    customer_id: int,
    delivered: date,
    amount: float,
) -> None:
    returned_on = delivered + timedelta(days=rng.randint(1, 10))
    is_returned = rng.random() < RETURN_RATES.get(product["category"], 0.025)
    if is_returned and returned_on <= LAST_DAY:
        db.execute(
            "INSERT INTO returns (order_item_id, returned_on, reason, refund_amount) "
            "VALUES (?, ?, ?, ?)",
            (item_id, returned_on.isoformat(), pick(rng, RETURN_REASONS), amount),
        )

    reviewed_on = delivered + timedelta(days=rng.randint(1, 20))
    if rng.random() < 0.28 and reviewed_on <= LAST_DAY:
        # Each product has its own quality. Returned items get low ratings.
        good = 0.62 + (product["id"] * 7 % 11) / 30
        chances = [40, 30, 20, 7, 3] if is_returned else [4, 6, 14, 36 * good, 60 * good]
        db.execute(
            "INSERT INTO reviews (product_id, customer_id, rating, reviewed_on) "
            "VALUES (?, ?, ?, ?)",
            (
                product["id"],
                customer_id,
                rng.choices([1, 2, 3, 4, 5], chances)[0],
                reviewed_on.isoformat(),
            ),
        )


def main() -> None:
    settings.shop_path.unlink(missing_ok=True)
    rng = random.Random(SEED)
    db = sqlite3.connect(settings.shop_path)
    try:
        db.executescript(SCHEMA)
        with db:
            products = add_products(db)
            customers = add_customers(db, rng)
            add_orders(db, rng, products, customers)
        db.execute("VACUUM")
        orders, revenue = db.execute(
            "SELECT COUNT(*), SUM(total) FROM orders WHERE status <> 'Cancelled'"
        ).fetchone()
    finally:
        db.close()
    print(f"Made {settings.shop_path.name}: {orders:,} orders worth {revenue:,.0f} rupees.")


if __name__ == "__main__":
    main()
