# QueryAI

Ask a database questions in plain English. QueryAI writes the SQL, checks it, runs it on a
read-only copy of the Chinook music store database, and shows the result.

## Folders

- `backend`: Python and FastAPI. Login, employee activity, dashboard data and database explorer.
- `frontend`: React. The pages are being built.

## Start the backend (Windows PowerShell)

    cd backend
    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    copy .env.example .env
    .venv\Scripts\python -m scripts.create_admin
    .venv\Scripts\python -m uvicorn app.main:app --reload

Put your own API keys in `backend/.env`. That file is never uploaded to GitHub.
All API routes are listed at http://localhost:8000/docs while the backend is running.

## Run the tests

    cd backend
    .venv\Scripts\python -m pytest

Sample data: [Chinook database](https://github.com/lerocha/chinook-database) by Luis Rocha.
