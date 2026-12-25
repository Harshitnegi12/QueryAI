"""Makes data/shop.sqlite: three years of sample orders for an Indian online store.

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

# Category: how often it is bought, and its products with prices in rupees.
CATALOGUE = {
    "Mobiles": (9, {
        "Android Smartphone 4 GB RAM, 64 GB": 8999, "5G Smartphone 6 GB RAM, 128 GB": 13999,
        "5G Smartphone 12 GB RAM, 256 GB": 32999, "Foldable Smartphone 512 GB": 89999,
        "Android Smartphone 3 GB RAM, 64 GB": 7499, "5G Smartphone 8 GB RAM, 128 GB": 16999,
        "5G Smartphone 8 GB RAM, 256 GB": 24999, "Keypad Mobile Phone, Dual SIM": 1499,
    }),
    "Electronics": (12, {
        "Wireless Bluetooth Earbuds": 1799, "Over-Ear Wireless Headphones": 2999,
        "Bluetooth Party Speaker": 5499, "Soundbar with Subwoofer": 7999,
        "Power Bank 20000 mAh": 1499, "Fast Charger 33 W": 699, "USB-C Charging Cable 1 m": 249,
        "Smart Watch with Heart Rate Monitor": 2499, "Laptop 14 inch, 8 GB RAM": 45999,
        "Tablet 10 inch, 64 GB": 17999, "Smart LED TV 43 inch": 26999, "Full HD Webcam": 1899,
    }),
    "Fashion": (18, {
        "Men's Cotton Kurta": 899, "Women's Silk Saree": 3499, "Women's Kurta Set": 1899,
        "Men's Nehru Jacket": 1699, "Women's Printed Dupatta": 499, "Men's Cotton T-Shirt": 499,
        "Men's Slim Fit Jeans": 1499, "Men's Formal Shirt": 1199, "Unisex Hoodie": 1599,
        "Men's Winter Jacket": 2999, "Women's Track Pants": 799, "Cotton Socks, Pack of 5": 349,
    }),
    "Footwear": (9, {
        "Women's Flat Sandals": 799, "Women's Embroidered Jutti": 999, "Flip Flops": 299,
        "Kids' School Shoes": 899, "Men's Running Shoes": 2499, "Men's Casual Sneakers": 1999,
        "Men's Leather Formal Shoes": 2999, "Women's Walking Shoes": 1699,
    }),
    "Home and Kitchen": (14, {
        "Pressure Cooker 5 Litre": 1899, "Mixer Grinder 750 W, 3 Jars": 3299,
        "Non-Stick Tawa 28 cm": 749, "Stainless Steel Dinner Set, 24 Pieces": 2199,
        "Steel Water Bottle 1 Litre": 399, "Insulated Lunch Box": 549,
        "Double Bedsheet with 2 Pillow Covers": 899, "Pillows, Pack of 2": 699,
        "Door Curtains, Pack of 2": 1099, "LED Bulb 9 W, Pack of 4": 399, "Wall Clock": 599,
        "Anti-Slip Doormat": 299,
    }),
    "Appliances": (5, {
        "Air Cooler 40 Litre": 7499, "Split AC 1.5 Ton": 36999, "Ceiling Fan 1200 mm": 1799,
        "Double Door Fridge 240 Litre": 23999, "Washing Machine 7 kg": 16999,
        "Room Heater 2000 W": 1999, "Water Geyser 15 Litre": 6499, "Steam Iron 1600 W": 1299,
    }),
    "Beauty": (10, {
        "Neem Face Wash 150 ml": 249, "Sunscreen SPF 50, 50 g": 449,
        "Aloe Vera Moisturiser 200 ml": 349, "Matte Lipstick": 399, "Waterproof Kajal": 199,
        "Coconut Hair Oil 500 ml": 299, "Anti-Dandruff Shampoo 650 ml": 379,
        "Hair Dryer 1200 W": 1199, "Cordless Beard Trimmer": 1399, "Perfume for Men 100 ml": 899,
    }),
    "Grocery": (13, {
        "Basmati Rice 5 kg": 649, "Whole Wheat Atta 10 kg": 479, "Toor Dal 2 kg": 329,
        "Mustard Oil 1 Litre": 189, "Mixed Dry Fruits 500 g": 799, "Kitchen Masala Combo": 449,
        "Assam Tea 1 kg": 499, "Filter Coffee Powder 500 g": 399, "Green Tea, 100 Bags": 299,
        "Butter Cookies 400 g": 149,
    }),
    "Books": (6, {
        "Python Programming for Beginners": 499, "Learn SQL Step by Step": 449,
        "Hindi Short Stories Collection": 249, "History of Modern India": 599,
        "UPSC General Studies Guide": 899, "Indian Home Cooking Recipes": 399,
        "Bedtime Stories for Children": 299, "Daily Planner Diary 2025": 349,
    }),
    "Sports and Toys": (7, {
        "Cricket Bat, Full Size": 1799, "Tennis Balls, Pack of 6": 349,
        "Badminton Racket Set": 999, "Football Size 5": 799, "Yoga Mat 6 mm": 699,
        "Dumbbell Set 10 kg": 1599, "Building Blocks Set for Kids": 899,
        "Remote Control Car": 1299, "Ludo and Carrom Board Set": 1099, "Soft Teddy Bear": 599,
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

# First and last names that go together. They are common names, not real customers.
NAMES = [
    ("Aarav Aditi Akash Aman Anjali Ankit Deepak Divya Gaurav Isha Karan Kavita Manish Megha Mohit "
     "Neha Nikhil Nisha Pooja Priya Rahul Ravi Ritu Rohit Sakshi Sandeep Shreya Sneha Varun Vikas",
     "Agarwal Bansal Chauhan Dubey Garg Goyal Gupta Jain Kumar Mathur Mishra Pandey Rathore Saxena "
     "Sharma Singh Srivastava Tiwari Verma Yadav"),
    ("Abhishek Ananya Arindam Debjani Moumita Payel Rituparna Sayan Soumya Subhajit Sourav Tanushree",
     "Banerjee Bose Chatterjee Das Dutta Ghosh Mukherjee Roy Sen"),
    ("Amandeep Arshdeep Gurpreet Harleen Harpreet Jaspreet Kirandeep Manpreet Navjot Rajveer Simran "
     "Sukhpreet", "Bedi Dhillon Gill Grewal Kaur Sandhu Sidhu Sodhi"),
    ("Bhavesh Chirag Darshan Dhruv Hetal Jignesh Krupa Mansi Nirali Parth Riddhi Urvashi",
     "Desai Joshi Mehta Modi Patel Shah Thakkar Trivedi"),
    ("Aditya Ajinkya Gauri Ketaki Mrunal Omkar Prajakta Pratik Rutuja Sachin Sayali Shubham Tejas "
     "Vaishnavi", "Chavan Deshmukh Deshpande Jadhav Joshi Kulkarni Patil Pawar Shinde"),
    ("Anusha Arun Bhavani Divya Ganesh Harini Karthik Keerthi Lakshmi Naveen Pavithra Praveen Ramya "
     "Sandhya Srinivas Suresh",
     "Gowda Hegde Iyer Krishnan Naidu Raghavan Raman Rao Reddy Shetty Subramanian Venkatesh"),
    ("Aiswarya Ajith Anoop Arya Athira Gokul Jishnu Nimisha Sreejith Vineeth Vidya",
     "Kurup Menon Nair Nambiar Panicker Pillai Warrier"),
    ("Aisha Arif Ayesha Faizan Farhan Fatima Imran Irfan Nida Rehan Saba Salman Sana Zaid Zoya",
     "Ahmed Ali Ansari Hussain Khan Malik Qureshi Shaikh Siddiqui Syed"),
    ("Alan Anita Joel Maria Neil Rachel Sheryl Steve", "Fernandes George Mathew Pereira Thomas"),
]

PAYMENT_METHODS = {"UPI": 48, "Card": 22, "Cash on delivery": 23, "Net banking": 7}
RETURN_REASONS = {"Wrong size": 34, "Damaged": 21, "Not as described": 20, "Changed my mind": 25}
RETURN_RATES = {"Fashion": 0.13, "Footwear": 0.11, "Mobiles": 0.05, "Electronics": 0.05}


def pick(rng: random.Random, weights: dict) -> str:
    return rng.choices(list(weights), list(weights.values()))[0]


def add_products(db: sqlite3.Connection) -> list[dict]:
    products = []
    for category_id, (category, (weight, items)) in enumerate(CATALOGUE.items(), start=1):
        db.execute("INSERT INTO categories VALUES (?, ?)", (category_id, category))
        for name, price in items.items():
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
                "INSERT INTO products VALUES (?, ?, ?, ?)", (product["id"], name, category_id, price)
            )
    return products


def add_customers(db: sqlite3.Connection, rng: random.Random) -> list[dict]:
    db.executemany(
        "INSERT INTO cities VALUES (?, ?, ?, ?, ?)",
        [(number, *city[:4]) for number, city in enumerate(CITIES, start=1)],
    )
    names = [
        f"{first} {last}"
        for first_names, last_names in NAMES
        for first in first_names.split()
        for last in last_names.split()
    ]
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
