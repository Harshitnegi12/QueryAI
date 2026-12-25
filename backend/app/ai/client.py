"""Talks to the AI. Gemini answers first, then a lighter Gemini, then Groq."""
from __future__ import annotations

import logging
import time
from collections.abc import Callable, Iterator
from functools import partial
from typing import TYPE_CHECKING

from pydantic import BaseModel

from app.config import settings

if TYPE_CHECKING:
    from langchain_core.language_models import BaseChatModel

logger = logging.getLogger(__name__)


class AiUnavailable(Exception):
    """No AI model could answer. The message is safe to show to the user."""


# When a model fails, it rests until this time, so the next question does not wait for it again.
_resting_until: dict[str, float] = {}


def _models() -> Iterator[tuple[str, Callable[[], BaseChatModel]]]:
    limits = {"timeout": settings.ai_timeout_seconds, "max_retries": 1}
    # LangChain is loaded with the first question, so the server itself starts fast.
    if settings.gemini_api_key:
        from langchain_google_genai import ChatGoogleGenerativeAI

        for name in filter(None, (settings.gemini_model, settings.gemini_backup_model)):
            yield name, partial(
                ChatGoogleGenerativeAI, model=name, api_key=settings.gemini_api_key, **limits
            )
    if settings.groq_api_key:
        from langchain_groq import ChatGroq

        name = settings.groq_model
        yield name, partial(ChatGroq, model=name, api_key=settings.groq_api_key, **limits)


def ask_ai[Answer: BaseModel](answer_type: type[Answer], instructions: str, message: str) -> Answer:
    """Ask the first model that works and return a checked answer."""
    models = list(_models())
    if not models:
        raise AiUnavailable("The AI is not set up yet. Add GEMINI_API_KEY to backend/.env.")

    ready = [model for model in models if _resting_until.get(model[0], 0) <= time.monotonic()]
    for name, create_model in ready or models:
        try:
            model = create_model().with_structured_output(answer_type, method="json_schema")
            answer = model.invoke([("system", instructions), ("human", message)])
            if isinstance(answer, answer_type):
                return answer
            logger.warning("%s returned an empty answer", name)
        except Exception as error:  # Any provider problem means: try the next one.
            logger.warning("%s failed: %s", name, type(error).__name__)
            _resting_until[name] = time.monotonic() + settings.ai_rest_minutes * 60

    raise AiUnavailable("The AI is busy or its free limit is used up. Please try again later.")
