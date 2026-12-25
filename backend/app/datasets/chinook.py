"""The music store: the Chinook sample database with famous Indian and world singers."""
from app.config import settings
from app.datasets.base import Dataset, PlanSql

RULES = """\
The database is Chinook, a digital music store, in SQLite. It holds famous Indian and world songs.
- An artist is the main singer or band of an album. A film album such as 'Aashiqui 2' has one Album \
row for each singer, all with the same title. The film's composer is in Track.Composer.
- Indian music has the genres Bollywood, Hindi Classics, Punjabi, Tamil, Telugu, Indian Pop, Sufi, \
Ghazal, Devotional and Indian Classical. 'Indian songs' means all of them.
- Revenue and sales are money: SUM(Invoice.Total), or SUM(InvoiceLine.UnitPrice * \
InvoiceLine.Quantity) when split by track, album, artist or genre.
- The country of a sale is Invoice.BillingCountry. The USA is stored as 'USA'.
- Dates are text like '2024-03-15 00:00:00'. Invoices run from 2021-01-01 to 2025-12-22.
- The Employee table holds the store's sample staff."""

TABLES = {
    "Artist": "Singers and bands, such as Arijit Singh and Queen. Use it for questions about the best or top artists.",
    "Album": "Albums and films, each row for one singer or band.",
    "Genre": "Music styles, such as Bollywood, Punjabi and Rock.",
    "MediaType": "File formats a track is sold in, such as MPEG or AAC.",
    "Track": "Every song in the store, with length, composer, price and genre.",
    "Playlist": "Named lists of tracks.",
    "PlaylistTrack": "Which tracks are on which playlist.",
    "InvoiceLine": "Each track sold, with price and quantity. Sales by track, artist or genre.",
    "Invoice": "Each purchase, with date, billing city, country and total. Revenue and sales over time.",
    "Customer": "People who buy from the store, with name, city, country and email.",
    "Employee": "Store staff who support customers, with job title and manager.",
}

LINE_REVENUE = "ROUND(SUM(InvoiceLine.UnitPrice * InvoiceLine.Quantity), 2)"
LINES = """
FROM InvoiceLine
JOIN Invoice USING (InvoiceId)
JOIN Track   USING (TrackId)
JOIN Album   USING (AlbumId)
JOIN Artist  USING (ArtistId)
JOIN Genre   USING (GenreId)
"""

# Chinook has no coordinates, so the middle of each country is written here.
COUNTRY_CENTRES = {
    "Argentina": (-34.6, -64.0), "Australia": (-25.3, 133.8), "Austria": (47.5, 14.5),
    "Belgium": (50.6, 4.7), "Brazil": (-10.8, -52.9), "Canada": (56.1, -106.3),
    "Chile": (-35.7, -71.5), "Czech Republic": (49.8, 15.5), "Denmark": (56.0, 9.5),
    "Finland": (64.0, 26.0), "France": (46.6, 2.4), "Germany": (51.2, 10.4),
    "Hungary": (47.2, 19.5), "India": (22.0, 79.0), "Ireland": (53.2, -8.0),
    "Italy": (42.8, 12.8), "Netherlands": (52.2, 5.5), "Norway": (61.5, 9.0),
    "Poland": (52.1, 19.4), "Portugal": (39.6, -8.0), "Spain": (40.2, -3.7),
    "Sweden": (62.0, 15.0), "USA": (39.8, -98.6), "United Kingdom": (54.0, -2.4),
}


def _centre(axis: int) -> str:
    cases = " ".join(f"WHEN '{name}' THEN {at[axis]}" for name, at in COUNTRY_CENTRES.items())
    return f"CASE BillingCountry {cases} END"


CHINOOK = Dataset(
    key="chinook",
    path=settings.chinook_path,
    currency="USD",
    tables=TABLES,
    rules=RULES,
    first_year=2021,
    last_year=2025,
    lines_sql=f"""
SELECT InvoiceId AS order_id, date(InvoiceDate) AS day,
       CAST(strftime('%Y', InvoiceDate) AS INTEGER) AS year,
       CAST(strftime('%m', InvoiceDate) AS INTEGER) AS month,
       FirstName || ' ' || LastName AS customer, Genre.Name AS category, BillingCountry AS place,
       Artist.Name AS product, 'Paid' AS status,
       InvoiceLine.UnitPrice * InvoiceLine.Quantity AS amount, InvoiceLine.Quantity AS units
{LINES}
JOIN Customer USING (CustomerId)
""",
    order_sql="""
SELECT InvoiceId AS order_id, date(InvoiceDate) AS day, FirstName || ' ' || LastName AS customer,
       BillingCountry AS place, 'Paid' AS status, NULL AS paid_by, Total AS total
FROM Invoice JOIN Customer USING (CustomerId)
WHERE InvoiceId = :order_id
""",
    order_items_sql="""
SELECT Track.Name AS name, Artist.Name AS product, Quantity AS units, InvoiceLine.UnitPrice AS price
FROM InvoiceLine
JOIN Track  USING (TrackId)
JOIN Album  USING (AlbumId)
JOIN Artist USING (ArtistId)
WHERE InvoiceId = :order_id
ORDER BY Track.Name
""",
    places_sql=f"""
SELECT DISTINCT BillingCountry AS place, '' AS area,
       {_centre(0)} AS latitude, {_centre(1)} AS longitude
FROM Invoice
""",
    chart_sql={
        "country": """
SELECT BillingCountry AS country, ROUND(SUM(Total), 2) AS revenue, COUNT(*) AS invoices
FROM Invoice GROUP BY country ORDER BY revenue DESC, country""",
        "artist": f"""
SELECT Artist.Name AS artist, {LINE_REVENUE} AS revenue, SUM(InvoiceLine.Quantity) AS tracks_sold
{LINES} GROUP BY ArtistId ORDER BY revenue DESC, artist""",
        "genre": f"""
SELECT Genre.Name AS genre, {LINE_REVENUE} AS revenue, SUM(InvoiceLine.Quantity) AS tracks_sold
{LINES} GROUP BY GenreId ORDER BY revenue DESC, genre""",
        "year": """
SELECT strftime('%Y', InvoiceDate) AS year, ROUND(SUM(Total), 2) AS revenue, COUNT(*) AS invoices
FROM Invoice GROUP BY year ORDER BY year""",
    },
    words={
        "product": ("artist", "artists"),
        "category": ("genre", "genres"),
        "place": ("country", "countries"),
        "orders": ("invoice", "invoices"),
    },
    units="tracks sold",
    plan=PlanSql(
        source=("FROM Invoice i", "JOIN InvoiceLine il USING (InvoiceId)"),
        joins={
            "product": (
                "JOIN Track t USING (TrackId)",
                "JOIN Album al USING (AlbumId)",
                "JOIN Artist ar USING (ArtistId)",
            ),
            "category": (
                "JOIN Track t USING (TrackId)",
                "JOIN Genre g ON g.GenreId = t.GenreId",
            ),
            "place": (),
        },
        groups={
            "product": "ar.Name",
            "category": "g.Name",
            "place": "i.BillingCountry",
            "month": "strftime('%m', i.InvoiceDate)",
        },
        measures={
            "revenue": "ROUND(SUM(il.UnitPrice * il.Quantity), 2)",
            "orders": "COUNT(DISTINCT i.InvoiceId)",
            "units": "SUM(il.Quantity)",
        },
        year="strftime('%Y', i.InvoiceDate)",
    ),
)
