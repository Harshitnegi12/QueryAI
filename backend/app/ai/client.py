"""Talks to the AI. Gemini answers first, Groq is the free backup."""
import logging
from collections.abc import Callable, Iterator

from langchain_core.language_models import BaseChatModel
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_groq import ChatGroq
from pydantic import BaseModel

from app.config import settings

logger = logging.getLogger(__name__)


class AiUnavailable(Exception):
    """No AI model could answer. The message is safe to show to the user."""


def _models() -> Iterator[tuple[str, Callable[[], BaseChatModel]]]:
    if settings.gemini_api_key:
        yield "Gemini", lambda: ChatGoogleGenerativeAI(
            model=settings.gemini_model,
            api_key=settings.gemini_api_key,
            timeout=settings.ai_timeout_seconds,
            max_retries=1,
        )
    if settings.groq_api_key:
        yield "Groq", lambda: ChatGroq(
            model=settings.groq_model,
            api_key=settings.groq_api_key,
            timeout=settings.ai_timeout_seconds,
            max_retries=1,
        )


def ask_ai[Answer: BaseModel](answer_type: type[Answer], instructions: str, message: str) -> Answer:
    """Ask the first model that works and return a checked answer."""
    models = list(_models())
    if not models:
        raise AiUnavailable("The AI is not set up yet. Add GEMINI_API_KEY to backend/.env.")

    for name, create_model in models:
        try:
            model = create_model().with_structured_output(answer_type, method="json_schema")
            answer = model.invoke([("system", instructions), ("human", message)])
            if isinstance(answer, answer_type):
                return answer
            logger.warning("%s returned an empty answer", name)
        except Exception as error:  # Any provider problem means: try the next one.
            logger.warning("%s failed: %s", name, type(error).__name__)

    raise AiUnavailable("The AI is busy or its free limit is used up. Please try again later.")
