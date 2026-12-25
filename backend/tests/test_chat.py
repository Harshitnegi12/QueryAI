"""The AI is replaced by prepared answers, so these tests need no key and no internet."""
import pytest

from app.ai import pipeline
from app.ai.client import AiUnavailable
from app.ai.models import Draft, Review
from app.ai.summary import summarize

GOOD_SQL = "SELECT BillingCountry AS country, ROUND(SUM(Total), 2) AS revenue\nFROM Invoice\nGROUP BY country\nORDER BY revenue DESC\nLIMIT 3"
WRONG_SQL = "SELECT BillingCountry AS country, COUNT(*) AS revenue FROM Invoice GROUP BY country"
OK = Review(is_correct=True, problem="")


def draft(sql, can_answer=True):
    return Draft(
        can_answer=can_answer,
        reason="" if can_answer else "The data has no weather.",
        title="Revenue by country",
        sql=sql,
        follow_ups=["And in 2024?", "By city?", "By year?", "One too many?"],
    )


@pytest.fixture
def fake_ai(monkeypatch):
    """Give the AI its answers in order. Returns the messages it was sent."""

    def _prepare(*answers):
        waiting, messages = list(answers), []

        def ask_ai(answer_type, instructions, message):
            messages.append(message)
            answer = waiting.pop(0)
            if isinstance(answer, Exception):
                raise answer
            assert isinstance(answer, answer_type)
            return answer

        monkeypatch.setattr(pipeline, "ask_ai", ask_ai)
        return messages

    return _prepare


def ask(client, question="Top countries by revenue", **extra):
    return client.post("/api/chat", json={"question": question, **extra})


def test_good_answer(client, login, fake_ai):
    login("employee")
    fake_ai(draft(GOOD_SQL + ";"), OK)
    answer = ask(client).json()
    assert answer["rows"][0] == ["USA", 523.06]
    assert answer["summary"] == "USA has the highest revenue: $523.06."
    assert answer["fixes"] == []
    assert len(answer["follow_ups"]) == 3


def test_verifier_problem_is_fixed(client, login, fake_ai):
    login("employee")
    problem = "This counts invoices instead of adding money."
    messages = fake_ai(
        draft(WRONG_SQL), Review(is_correct=False, problem=problem), draft(GOOD_SQL), OK
    )
    assert ask(client).json()["fixes"] == [problem]
    assert problem in messages[2]
    assert client.get("/api/history/stats").json()["corrected"] == 1


def test_unsafe_sql_never_reaches_the_verifier(client, login, fake_ai):
    login("employee")
    messages = fake_ai(draft("DROP TABLE Artist"), draft(GOOD_SQL), OK)
    assert ask(client).status_code == 200
    assert len(messages) == 3


def test_gives_up_after_three_tries(client, login, fake_ai):
    login("employee")
    fake_ai(*[draft("SELECT Missing FROM Artist")] * 3)
    response = ask(client)
    assert response.status_code == 422
    assert "another way" in response.json()["detail"]
    row = client.get("/api/history", params={"result": "not_answered"}).json()[0]
    assert (row["status"], row["corrections"]) == ("failed", 3)


def test_question_outside_the_data(client, login, fake_ai):
    login("employee")
    fake_ai(draft("", can_answer=False))
    response = ask(client, "Will it rain?")
    assert response.status_code == 422
    assert response.json()["detail"] == "The data has no weather."


def test_ai_not_available(client, login, fake_ai):
    login("employee")
    fake_ai(AiUnavailable("Please try again later."))
    assert ask(client).status_code == 503


def test_same_question_needs_no_new_ai_call(client, login, fake_ai):
    login("employee")
    messages = fake_ai(draft(GOOD_SQL), OK)
    first = ask(client).json()
    second = ask(client, "top countries BY revenue").json()
    assert second["rows"] == first["rows"]
    assert len(messages) == 2


def test_follow_up_knows_the_earlier_question(client, login, fake_ai):
    login("employee")
    messages = fake_ai(draft(GOOD_SQL), OK, draft(GOOD_SQL), OK, draft(GOOD_SQL), OK)
    first = ask(client).json()
    ask(client, "and in 2024?", earlier_ids=[first["id"]])
    assert "Top countries by revenue" in messages[2]

    # On its own, the same short text has another meaning and must not be reused.
    ask(client, "and in 2024?")
    assert len(messages) == 6


def test_history_is_private(client, login, fake_ai):
    login("employee")
    fake_ai(draft(GOOD_SQL), OK)
    ask(client)
    assert len(client.get("/api/history", params={"search": "COUNTRIES"}).json()) == 1
    assert client.get("/api/history", params={"everyone": True}).status_code == 403

    login("admin")
    assert client.get("/api/history").json() == []
    assert len(client.get("/api/history", params={"everyone": True}).json()) == 1


@pytest.mark.parametrize(
    ("columns", "rows", "expected"),
    [
        (["name"], [], "No rows match this question."),
        (["never_sold"], [[1519]], "Never sold: 1,519."),
        (["Name"], [["A"], ["B"]], "Found 2 rows."),
        (["artist", "tracks"], [["A", 2], ["B", 9]], "B has the highest tracks: 9."),
    ],
)
def test_summary(columns, rows, expected):
    assert summarize({"columns": columns, "rows": rows, "truncated": False}) == expected
