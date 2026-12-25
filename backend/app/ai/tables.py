"""Finds the tables a question is about, with Pinecone.

Pinecone turns the description of each table and the question into numbers, and returns the
tables that are closest in meaning. The writer agent then reads a short schema. Without a key,
or when Pinecone does not answer, it reads all tables.
"""
import logging
import time
from collections import deque

import httpx

from app.config import settings
from app.datasets.base import Dataset

logger = logging.getLogger(__name__)

INDEX = "queryai-tables"
API = "https://api.pinecone.io/indexes"
TABLES_FOUND = 4
SCHEMA = {"fields": {"about": {"type": "string", "embed": {"model": "llama-text-embed-v2"}}}}

_host: str | None = None  # The address of the index, asked once.


def find_tables(data: Dataset, question: str) -> set[str] | None:
    """The tables for this question and the ones that connect them. None means all tables."""
    if not settings.pinecone_api_key:
        return None
    try:
        search = {
            "top_k": TABLES_FOUND,
            "score_by": [{"type": "embed", "fields": ["about"], "query": question}],
            "include_fields": [],
        }
        matches = _call("POST", _documents(data, "search"), search)["matches"]
    except (httpx.HTTPError, KeyError) as error:
        logger.warning("Pinecone failed: %s", type(error).__name__)
        return None
    known = set(data.db.list_tables())
    found = [match["_id"] for match in matches if match["_id"] in known]
    return add_links(data, found) if found else None


def add_links(data: Dataset, found: list[str]) -> set[str]:
    """Add the tables on the shortest way between the found ones, so they can be joined."""
    links: dict[str, set[str]] = {table: set() for table in data.db.list_tables()}
    for table in links:
        for key in data.db.describe_table(table)["foreign_keys"]:
            links[table].add(key["references_table"])
            links[key["references_table"]].add(table)

    tables = {found[0]}
    for goal in found[1:]:
        tables.update(_shortest_way(links, tables, goal))
    return tables


def _shortest_way(links: dict[str, set[str]], start: set[str], goal: str) -> list[str]:
    waiting = deque([table] for table in sorted(start))
    seen = set(start)
    while waiting:
        way = waiting.popleft()
        if way[-1] == goal:
            return way
        for table in sorted(links[way[-1]] - seen):
            seen.add(table)
            waiting.append([*way, table])
    return [goal]


def save_tables(data: Dataset) -> int:
    """Send the description of every table to Pinecone. Used by scripts/fill_pinecone.py."""
    documents = [
        {"_id": table, "about": f"{table}: {data.tables[table]} Columns: {_columns(data, table)}."}
        for table in data.db.list_tables()
    ]
    _call("POST", _documents(data, "upsert"), {"documents": documents})
    return len(documents)


def create_index(wait_seconds: int = 120) -> None:
    """Make the index when it does not exist, and wait until it can be used."""
    if INDEX not in [index["name"] for index in _call("GET", API)["indexes"]]:
        _call("POST", API, {"name": INDEX, "schema": SCHEMA})
    deadline = time.monotonic() + wait_seconds
    while not _call("GET", f"{API}/{INDEX}")["status"]["ready"]:
        if time.monotonic() > deadline:
            raise TimeoutError("Pinecone is still preparing the index. Try again in a minute.")
        time.sleep(3)


def _columns(data: Dataset, table: str) -> str:
    return ", ".join(column["name"] for column in data.db.describe_table(table)["columns"])


def _documents(data: Dataset, action: str) -> str:
    """Each database has its own namespace in the index."""
    global _host
    _host = _host or _call("GET", f"{API}/{INDEX}")["host"]
    return f"https://{_host}/namespaces/{data.key}/documents/{action}"


def _call(method: str, url: str, body: dict | None = None) -> dict:
    headers = {"Api-Key": settings.pinecone_api_key, "X-Pinecone-Api-Version": "2026-10"}
    timeout = settings.pinecone_timeout_seconds
    response = httpx.request(method, url, headers=headers, json=body, timeout=timeout)
    response.raise_for_status()
    return response.json()
