"""The AI part of QueryAI, built on LangChain."""
import sys

# LangChain's logging helper can use a fast JSON library, meteorjson, whose publisher Windows
# cannot confirm. Marking it as missing makes the helper use Python's own json instead.
sys.modules["meteorjson"] = None
