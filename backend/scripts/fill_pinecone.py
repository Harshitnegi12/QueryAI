"""Describe the tables to Pinecone, once. Run from the backend folder: python -m scripts.fill_pinecone"""
from app.ai.tables import create_index, save_tables
from app.config import settings
from app.datasets import DATASETS


def main() -> None:
    if not settings.pinecone_api_key:
        raise SystemExit("Add PINECONE_API_KEY to backend/.env first.")
    create_index()
    for data in DATASETS.values():
        print(f"{data.key}: {save_tables(data)} tables saved")


if __name__ == "__main__":
    main()
