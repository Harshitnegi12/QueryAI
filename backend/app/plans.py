"""Simple questions as a small form, for example "Top 5 products by revenue in 2025".

A plan is turned into SQL with a template, so changing a word of the question needs no AI.
Each word and each SQL line has a role, so the page can show which word made which line.
"""
import re
from typing import Literal

from pydantic import BaseModel, Field

from app import sales
from app.datasets.base import Dataset

GROUP, MEASURE, FILTER, LIMIT, PLAIN = 1, 2, 3, 4, 0
LIMITS = (3, 5, 8, 10)
MAX_ROWS = 10
NAMES_OFFERED = 8
MEASURE_COLUMNS = {"revenue": "revenue", "orders": "orders", "units": "units_sold"}
LIST_OF = {"category": "categories", "place": "places"}


class Plan(BaseModel):
    group: Literal["product", "category", "place", "month", "total"]
    measure: Literal["revenue", "orders", "units"] = "revenue"
    year: int | None = None
    limit: int = Field(5, ge=1, le=MAX_ROWS)
    category: str | None = Field(None, max_length=200)
    place: str | None = Field(None, max_length=200)

    @property
    def has_limit(self) -> bool:
        return self.group not in ("month", "total")

    @property
    def filters(self) -> dict[str, str]:
        """The picked names. Grouping by city makes a city filter pointless."""
        names = {"category": self.category, "place": self.place}
        return {name: value for name, value in names.items() if value and name != self.group}


def write_sql(data: Dataset, plan: Plan) -> list[tuple[int, str]]:
    """The query as (role, line) pairs."""
    sql = data.plan
    measure = f"{sql.measures[plan.measure]} AS {MEASURE_COLUMNS[plan.measure]}"
    label = plan.group if plan.group == "month" else data.words.get(plan.group, ("",))[0]

    if plan.group == "total":
        lines = [(MEASURE, f"SELECT {measure}")]
    else:
        lines = [
            (GROUP, f"SELECT {sql.groups[plan.group]} AS {label},"),
            (MEASURE, f"       {measure}"),
        ]

    joins = list(sql.source)
    for name in (plan.group, *plan.filters):
        joins += [join for join in sql.joins.get(name, ()) if join not in joins]
    lines += [(PLAIN, join) for join in joins]

    conditions = [(PLAIN, sql.always)] if sql.always else []
    if plan.year:
        conditions.append((FILTER, f"{sql.year} = '{plan.year}'"))
    for name, value in plan.filters.items():
        conditions.append((FILTER, f"{sql.groups[name]} = '{value.replace("'", "''")}'"))
    for index, (role, condition) in enumerate(conditions):
        lines.append((role, f"{'  AND' if index else 'WHERE'} {condition}"))

    if plan.group == "month":
        lines += [(GROUP, "GROUP BY month"), (LIMIT, "ORDER BY month")]
    elif plan.has_limit:
        order = f"ORDER BY {MEASURE_COLUMNS[plan.measure]} DESC, {label}"
        lines += [(GROUP, f"GROUP BY {label}"), (LIMIT, order), (LIMIT, f"LIMIT {plan.limit}")]
    return lines


def write_words(data: Dataset, plan: Plan) -> list[dict]:
    """The question in pieces. A piece with a `key` can be changed."""

    def plain(text: str) -> dict:
        return {"text": text, "role": PLAIN, "key": None}

    measure = {"text": _measure_name(data, plan.measure), "role": MEASURE, "key": "measure"}
    if plan.group == "total":
        group = [{"text": "Total", "role": GROUP, "key": "group"}, plain(" "), measure]
    elif plan.group == "month":
        measure["text"] = measure["text"].capitalize()
        group = [measure, plain(" by "), {"text": "month", "role": GROUP, "key": "group"}]
    else:
        group = [
            {"text": f"Top {plan.limit}", "role": LIMIT, "key": "limit"},
            plain(" "),
            {"text": data.words[plan.group][1], "role": GROUP, "key": "group"},
            plain(" by "),
            measure,
        ]
    when = str(plan.year) if plan.year else "all years"
    words = [*group, plain(" in "), {"text": when, "role": FILTER, "key": "year"}]
    for name, value in plan.filters.items():
        words += [plain(", only "), {"text": value, "role": FILTER, "key": name}]
    return words


def question_of(data: Dataset, plan: Plan) -> str:
    return "".join(word["text"] for word in write_words(data, plan))


def offer_changes(data: Dataset, plan: Plan) -> dict[str, list[dict]]:
    """For each word: the choices, each with the change it makes to the plan."""

    def choices(key: str, options: list[tuple[str, object]]) -> list[dict]:
        current = getattr(plan, key)
        return [
            {"text": text, "change": {key: value}, "selected": value == current}
            for text, value in options
        ]

    offers = {
        "measure": choices("measure", [(_measure_name(data, m), m) for m in MEASURE_COLUMNS]),
        "group": choices(
            "group",
            [(data.words[g][1], g) for g in ("product", "category", "place")]
            + [("month", "month"), ("total", "total")],
        ),
        "limit": choices("limit", [(f"Top {number}", number) for number in LIMITS]),
        "year": choices("year", [(str(year), year) for year in data.years] + [("all years", None)]),
    }
    everything = sales.summarise(data.key, sales.Filters())
    for name, rows in LIST_OF.items():
        names = [row["name"] for row in everything[rows][:NAMES_OFFERED]]
        offers[name] = choices(name, [("Remove this filter", None), *((n, n) for n in names)])
    return offers


def describe_plan(data: Dataset, plan: Plan) -> dict:
    """Everything the page needs to show a question that can be changed."""
    return {
        "plan": plan.model_dump(),
        "words": write_words(data, plan),
        "changes": offer_changes(data, plan),
        "sql_lines": write_sql(data, plan),
    }


def find_plan(data: Dataset, question: str, result: dict) -> Plan | None:
    """The plan behind a typed question, or None.

    The words are only a guess, so the plan's own query must give the same numbers as the
    checked answer. Otherwise changing a word would silently answer something else.
    """
    plan = _read_question(data, question)
    if plan is None or not result["rows"]:
        return None
    if plan.has_limit:
        if len(result["rows"]) > MAX_ROWS:
            return None
        plan.limit = len(result["rows"])
    own = data.db.run_query(sql_text(data, plan))
    return plan if _numbers(own) == _numbers(result) else None


def sql_text(data: Dataset, plan: Plan) -> str:
    return "\n".join(line for _, line in write_sql(data, plan))


def _numbers(result: dict) -> list:
    """The last column, because queries put the number they are about last."""
    last = [row[-1] for row in result["rows"]]
    return [round(value, 2) if isinstance(value, int | float) else value for value in last]


def _read_question(data: Dataset, question: str) -> Plan | None:
    text = question.lower()

    def mentions(*words: str) -> bool:
        return any(re.search(rf"\b{re.escape(word)}\b", text) for word in words)

    groups = [name for name in ("product", "category", "place") if mentions(*data.words[name])]
    if mentions("month", "months", "monthly"):
        groups.append("month")
    if mentions("total") and not groups:
        groups.append("total")
    years = [int(year) for year in re.findall(r"\b(?:19|20)\d\d\b", text)]
    if len(groups) != 1 or len(years) > 1 or any(year not in data.years for year in years):
        return None

    if mentions(*data.words["orders"]):
        measure = "orders"
    elif mentions("units", "quantity", data.units):
        measure = "units"
    else:
        measure = "revenue"

    everything = sales.summarise(data.key, sales.Filters())
    named = {
        name: next((row["name"] for row in everything[rows] if mentions(row["name"].lower())), None)
        for name, rows in LIST_OF.items()
    }
    return Plan(group=groups[0], measure=measure, year=years[0] if years else None, **named)


def _measure_name(data: Dataset, measure: str) -> str:
    return {"orders": data.words["orders"][1], "units": data.units}.get(measure, "revenue")
