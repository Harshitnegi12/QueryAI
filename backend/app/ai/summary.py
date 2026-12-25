"""One plain sentence for each result. It is built from the rows, so it cannot be wrong."""
MONEY_WORDS = ("revenue", "sales", "total", "price", "spent", "spend", "amount")


def summarize(result: dict) -> str:
    columns, rows = result["columns"], result["rows"]
    if not rows:
        return "No rows match this question."

    if len(rows) == 1:
        pairs = zip(columns, rows[0], strict=True)
        facts = ", ".join(f"{_label(name)}: {_format(name, value)}" for name, value in pairs)
        return f"{facts}."

    count = f"{len(rows):,}{'+' if result['truncated'] else ''}"
    number = _find_number_column(rows)
    if number is None or result["truncated"]:
        return f"Found {count} rows."

    top = max(rows, key=lambda row: row[number] if row[number] is not None else float("-inf"))
    name = next((str(value) for value in top if isinstance(value, str)), None)
    if name is None:
        return f"Found {count} rows."
    value = _format(columns[number], top[number])
    return f"{name} has the highest {_label(columns[number]).lower()}: {value}."


def _find_number_column(rows: list[list]) -> int | None:
    """The last column that holds only numbers, which is where queries put the measure."""
    for index in reversed(range(len(rows[0]))):
        values = [row[index] for row in rows if row[index] is not None]
        if values and all(isinstance(value, int | float) for value in values):
            return index
    return None


def _label(column: str) -> str:
    spaced = "".join(f" {char}" if char.isupper() else char for char in column)
    return " ".join(spaced.replace("_", " ").split()).capitalize()


def _format(column: str, value: object) -> str:
    if value is None:
        return "nothing"
    if isinstance(value, float) and any(word in column.lower() for word in MONEY_WORDS):
        return f"${value:,.2f}"
    if isinstance(value, int | float):
        return f"{value:,}"
    return str(value)
