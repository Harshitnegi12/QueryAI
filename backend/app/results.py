"""Understands a query result: column formats, the right chart and one plain sentence.

Everything here is worked out from the rows, never by the AI, so it cannot be invented.
"""
import re

TIME_NAME = re.compile(r"year|month|quarter|week|day|date|period", re.IGNORECASE)
MONEY_NAME = re.compile(r"revenue|sales|price|spent|spend|amount|refund|order_?value|(^|invoice_?)total$", re.IGNORECASE)
MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
MAX_BARS = 20


def describe(result: dict, currency: str) -> dict:
    """What the page needs to show a result."""
    formats = _find_formats(result, currency)
    chart = _make_chart(result, formats)
    return {"formats": formats, "chart": chart, "summary": _summarize(result, formats, chart)}


def _find_formats(result: dict, currency: str) -> list[str]:
    """The currency for money, 'number' or 'text' for each column. Years and ids count as text."""
    formats = []
    for index, name in enumerate(result["columns"]):
        values = [row[index] for row in result["rows"] if row[index] is not None]
        is_number = bool(values) and all(isinstance(value, int | float) for value in values)
        if not is_number or TIME_NAME.fullmatch(name) or re.search(r"(Id|_id)$|^id$", name):
            formats.append("text")
        elif MONEY_NAME.search(name) and any(isinstance(value, float) for value in values):
            formats.append(currency)
        else:
            formats.append("number")
    return formats


def _find_measure(formats: list[str]) -> int | None:
    """The last number column, because queries put the number they are about last."""
    numbers = [index for index, kind in enumerate(formats) if kind != "text"]
    return numbers[-1] if numbers else None


def _make_chart(result: dict, formats: list[str]) -> dict | None:
    """One number, a line over time, or bars. None if only a table makes sense."""
    columns, rows = result["columns"], result["rows"]
    measure = _find_measure(formats)
    if measure is None or not rows:
        return None

    labels = [
        index
        for index, name in enumerate(columns)
        if formats[index] == "text" and not re.search(r"(Id|_id)$|^id$", name)
    ]
    if len(rows) == 1:
        kind = "number"
    elif not labels:
        return None
    elif len(labels) == 1 and TIME_NAME.search(columns[labels[0]]):
        kind = "line"
    else:
        kind = "bar"

    shown = rows if kind == "line" else rows[:MAX_BARS]
    return {
        "type": kind,
        "measure": label_column(columns[measure]),
        "format": formats[measure],
        "rows": [
            {
                "name": _join_labels([columns[i] for i in labels], [row[i] for i in labels]),
                "value": row[measure] or 0,
            }
            for row in shown
        ],
    }


def _summarize(result: dict, formats: list[str], chart: dict | None) -> str:
    rows = result["rows"]
    if not rows:
        return "No rows match this question."
    if len(rows) == 1:
        facts = (
            f"{label_column(name)}: {format_value(value, kind)}"
            for name, value, kind in zip(result["columns"], rows[0], formats, strict=True)
        )
        return f"{', '.join(facts)}."

    found = f"Found {len(rows):,}{'+' if result['truncated'] else ''} rows."
    if chart is None or result["truncated"]:
        return found

    # Say "highest" or "lowest" only when the order of the rows proves it.
    values = [row[_find_measure(formats)] or 0 for row in rows]
    if chart["type"] == "line" or values[0] == max(values):
        word, value = "highest", max(values)
    elif values[0] == min(values):
        word, value = "lowest", min(values)
    else:
        return found
    if values.count(value) > 1:
        return found
    name = chart["rows"][values.index(value)]["name"]
    return f"{name} has the {word} {chart['measure'].lower()}: {format_value(value, chart['format'])}."


def label_column(column: str) -> str:
    """'total_revenue' and 'TotalRevenue' become 'Total revenue'."""
    spaced = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", column).replace("_", " ")
    return " ".join(spaced.split()).capitalize()


def _join_labels(columns: list[str], values: list) -> str:
    """'Ana Li, Brazil' from the columns FirstName, LastName and Country."""
    text = ""
    for index, (column, value) in enumerate(zip(columns, values, strict=True)):
        follows_first_name = index > 0 and "first" in columns[index - 1].lower()
        separator = " " if follows_first_name else ", "
        text += (separator if index else "") + _label_value(column, value)
    return text


def _label_value(column: str, value: object) -> str:
    text = "Unknown" if value is None else str(value)
    if "month" in column.lower() and text.isdigit() and 1 <= int(text) <= 12:
        return MONTHS[int(text) - 1]
    return text


def format_value(value: object, kind: str) -> str:
    if value is None:
        return "nothing"
    if kind == "USD":
        return f"${value:,.2f}"
    if kind == "INR":
        return format_rupees(value)
    if kind == "number":
        return f"{value:,}"
    return str(value)


def format_rupees(value: float) -> str:
    """1234567.5 becomes ₹12,34,567.50, grouped the Indian way. Whole rupees have no decimals."""
    rupees, paise = f"{abs(value):.2f}".split(".")
    head, tail = rupees[:-3], rupees[-3:]
    groups = [head[max(end - 2, 0) : end] for end in range(len(head), 0, -2)][::-1]
    text = ",".join([*groups, tail])
    return f"{'-' if value < 0 else ''}₹{text}{'' if paise == '00' else f'.{paise}'}"
