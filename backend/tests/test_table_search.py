"""Pinecone is replaced by prepared answers, so these tests need no key."""
import httpx

from app.ai import tables
from app.ai.prompts import writer_instructions
from app.config import settings
from app.datasets import DATASETS

CHINOOK = DATASETS["chinook"]


def use_pinecone(monkeypatch, answer):
    """`answer` gets the method, address and body of each call."""
    monkeypatch.setattr(settings, "pinecone_api_key", "test-key")
    monkeypatch.setattr(tables, "_host", "test.pinecone.io")
    monkeypatch.setattr(tables, "_call", answer)


def test_every_table_is_described():
    for data in DATASETS.values():
        assert set(data.tables) == set(data.db.list_tables())


def test_all_tables_without_a_key():
    assert tables.find_tables(CHINOOK, "Top artists") is None


def test_found_tables_can_be_joined(monkeypatch):
    matches = [{"_id": "Artist"}, {"_id": "InvoiceLine"}, {"_id": "Unknown"}]
    use_pinecone(monkeypatch, lambda *call: {"matches": matches})
    found = tables.find_tables(CHINOOK, "Top artists by revenue")
    assert found == {"Artist", "Album", "Track", "InvoiceLine"}
    prompt = writer_instructions(CHINOOK, found)
    assert "Track(" in prompt
    assert "Playlist(" not in prompt


def test_all_tables_when_pinecone_fails(monkeypatch):
    def fail(*call):
        raise httpx.ConnectError("no internet")

    use_pinecone(monkeypatch, fail)
    assert tables.find_tables(CHINOOK, "Top artists") is None


def test_saving_the_tables(monkeypatch):
    calls = []
    use_pinecone(monkeypatch, lambda *call: calls.append(call) or {})
    assert tables.save_tables(CHINOOK) == 11
    [(_, address, body)] = calls
    assert address == "https://test.pinecone.io/namespaces/chinook/documents/upsert"
    assert "BillingCountry" in next(item["about"] for item in body["documents"] if item["_id"] == "Invoice")
