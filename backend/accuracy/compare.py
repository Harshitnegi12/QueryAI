"""Decides whether two query results say the same thing."""
from collections import Counter
from itertools import product

MAX_MATCHES_TO_TRY = 5000


def same_answer(expected: list[list], actual: list[list], ordered: bool) -> bool:
    """Every expected column must be there. Column names, order and extra columns do not matter."""
    if len(expected) != len(actual):
        return False
    if not expected:
        return True

    wanted = _columns(expected)
    found = _with_joined_names(_columns(actual))
    choices = [[column for column in found if Counter(column) == Counter(want)] for want in wanted]

    want_rows = list(zip(*wanted))
    for tried, picked in enumerate(product(*choices)):
        if tried == MAX_MATCHES_TO_TRY:
            return False
        rows = list(zip(*picked))
        if rows == want_rows or (not ordered and Counter(rows) == Counter(want_rows)):
            return True
    return False


def _columns(rows: list[list]) -> list[tuple]:
    return [tuple(_simple(value) for value in column) for column in zip(*rows)]


def _simple(value: object) -> object:
    """'03' equals 3, and 5.654 equals 5.65."""
    try:
        return round(float(value), 2)
    except (TypeError, ValueError):
        return str(value).strip()


def _with_joined_names(columns: list[tuple]) -> list[tuple]:
    """First name and last name in two columns count as one full name."""
    joined = [
        tuple(f"{first} {last}" for first, last in zip(left, right))
        for left, right in zip(columns, columns[1:])
        if all(isinstance(value, str) for value in left + right)
    ]
    return columns + joined
