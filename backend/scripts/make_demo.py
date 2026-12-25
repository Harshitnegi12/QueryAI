"""Saves the answers of the landing demo and the map of the login page.

Visitors then never use the AI or the database.

Run it again after the sample data or the SQL templates change:
    python -m scripts.make_demo
"""
import json
from itertools import product
from pathlib import Path

from app import sales
from app.datasets import DATASETS
from app.plans import MAX_ROWS, MEASURE_COLUMNS, Plan, offer_changes, sql_text, write_sql, write_words
from app.results import describe

OUTPUT = Path(__file__).parents[2] / "frontend" / "src" / "data"
GROUPS = ("product", "category", "place", "month", "total")
WORDS = ("group", "measure", "year", "limit")


def make_demo() -> dict:
    data = DATASETS["chinook"]
    answers = {}
    for group, measure, year in product(GROUPS, MEASURE_COLUMNS, (*data.years, None)):
        # The longest list is saved. The page cuts it to the chosen "Top 5".
        plan = Plan(group=group, measure=measure, year=year, limit=MAX_ROWS)
        shown = describe(data.db.run_query(sql_text(data, plan)), data.currency)
        answers[f"{group} {measure} {year or 'all'}"] = {
            "words": write_words(data, plan),
            "sql": write_sql(data, plan),
            "chart": shown["chart"],
            "summary": shown["summary"],
        }
    offers = offer_changes(data, Plan(group="product"))
    changes = {
        word: [{"text": offer["text"], "change": offer["change"]} for offer in offers[word]]
        for word in WORDS
    }
    return {"changes": changes, "answers": answers}


def make_login_map() -> list[dict]:
    """Revenue of each country in the last year, with its position."""
    data = DATASETS["chinook"]
    keep = ("name", "latitude", "longitude", "revenue")
    rows = sales.places(data.key, sales.Filters(year=data.last_year))
    return [{key: row[key] for key in keep} for row in rows]


def save(name: str, content: object) -> None:
    path = OUTPUT / name
    path.write_text(json.dumps(content, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Saved {path} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    save("demo.json", make_demo())
    save("loginMap.json", make_login_map())
