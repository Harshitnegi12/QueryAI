"""The shape of every answer we expect from the AI."""
from pydantic import BaseModel, Field


class Draft(BaseModel):
    """First agent: turns the question into SQL."""

    can_answer: bool = Field(description="False if the database cannot answer the question")
    reason: str = Field(description="If can_answer is false, one short sentence saying why")
    title: str = Field(description="A short title for the result, at most 8 words")
    sql: str = Field(
        description="One SQLite SELECT statement with a line break before each clause, or empty text"
    )
    follow_ups: list[str] = Field(description="Three short questions the user could ask next")


class Review(BaseModel):
    """Second agent: checks that the SQL answers the question."""

    is_correct: bool
    problem: str = Field(description="If wrong, one simple sentence on what to fix, else empty")
