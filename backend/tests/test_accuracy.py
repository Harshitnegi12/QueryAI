"""Checks the accuracy test itself. No AI is used here."""
import pytest

from accuracy import run
from accuracy.compare import same_answer
from app.ai import pipeline
from app.ai.models import Draft, Review
from app.db import chinook


def test_fifty_different_questions():
    assert len({item["question"] for item in run.QUESTIONS}) == 50
    assert len({item["id"] for item in run.QUESTIONS}) == 50


@pytest.mark.parametrize("item", run.QUESTIONS, ids=lambda item: item["question"][:40])
def test_correct_sql_runs(item):
    chinook.check_query(item["sql"])
    rows = chinook.run_query(item["sql"])["rows"]
    assert rows and rows[0][0] is not None


@pytest.mark.parametrize(
    ("expected", "actual", "ordered", "same"),
    [
        ([["USA", 5.65]], [["USA", 5.654]], True, True),
        ([["USA", 5]], [[5, "USA", "extra"]], True, True),
        ([["Ana Li"]], [["Ana", "Li"]], True, True),
        ([[3, 1.0]], [["03", 1]], True, True),
        ([["A", 2], ["B", 1]], [["B", 1], ["A", 2]], False, True),
        ([["A", 2], ["B", 1]], [["B", 1], ["A", 2]], True, False),
        ([["A", 2], ["B", 1]], [["A", 1], ["B", 2]], False, False),
        ([["A"]], [["A"], ["A"]], False, False),
        ([[5]], [[6]], False, False),
    ],
)
def test_same_answer(expected, actual, ordered, same):
    assert same_answer(expected, actual, ordered) is same


def test_verifier_gets_the_credit(monkeypatch):
    item = next(i for i in run.QUESTIONS if i["question"] == "How many tracks were never sold?")
    wrong = "SELECT COUNT(*) FROM InvoiceLine"
    draft = {"can_answer": True, "reason": "", "title": "", "follow_ups": []}
    answers = [
        Draft(sql="SELECT nothing FROM Nowhere", **draft),
        Draft(sql=wrong, **draft),
        Review(is_correct=False, problem="Counts sold tracks."),
        Draft(sql=item["sql"], **draft),
        Review(is_correct=True, problem=""),
    ]
    monkeypatch.setattr(pipeline, "ask_ai", lambda *_: answers.pop(0))
    row = run.ask(item)
    assert (row["without_verifier"], row["with_verifier"], row["calls"]) == (False, True, 5)
    assert row["first_sql"] == wrong
