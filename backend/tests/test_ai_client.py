"""Checks what happens when an AI model is busy. No real AI is used."""
import pytest

from app.ai import client
from app.ai.models import Review
from app.config import settings

OK = Review(is_correct=True, problem="")


@pytest.fixture
def models(monkeypatch):
    """Two pretend models. Set works[name] to False to make one fail."""
    works, asked = {"main": True, "backup": True}, []

    class Model:
        def __init__(self, name):
            self.name = name

        def with_structured_output(self, *_, **__):
            return self

        def invoke(self, _):
            asked.append(self.name)
            if not works[self.name]:
                raise TimeoutError
            return OK

    monkeypatch.setattr(client, "_resting_until", {})
    monkeypatch.setattr(
        client, "_models", lambda: [(name, lambda name=name: Model(name)) for name in works]
    )
    return works, asked


def test_main_model_answers(models):
    assert client.ask_ai(Review, "", "") == OK
    assert models[1] == ["main"]


def test_busy_model_is_skipped_next_time(models):
    works, asked = models
    works["main"] = False
    client.ask_ai(Review, "", "")
    client.ask_ai(Review, "", "")
    assert asked == ["main", "backup", "backup"]


def test_all_models_busy(models):
    works, asked = models
    works.update(main=False, backup=False)
    for _ in range(2):
        with pytest.raises(client.AiUnavailable):
            client.ask_ai(Review, "", "")
    assert asked == ["main", "backup"] * 2


def test_missing_key(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "")
    monkeypatch.setattr(settings, "groq_api_key", "")
    with pytest.raises(client.AiUnavailable, match="not set up"):
        client.ask_ai(Review, "", "")
