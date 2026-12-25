# QueryAI

Ask a database questions in plain English. QueryAI writes the SQL, checks it, runs it on a
read-only copy of the Chinook music store database, and shows the result.

## Folders

- `backend`: Python and FastAPI. Login, employee activity, dashboard data and database explorer.
- `frontend`: React and Tailwind CSS. Landing, login and home are ready, the other pages are being built.

## Set up once (Command Prompt)

    cd backend
    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    copy .env.example .env
    cd ..\frontend
    npm install

Put your own API keys in `backend/.env`. That file is never uploaded to GitHub.

## Start the app

Open this folder in VS Code.

1. First time only: **Terminal > Run Task > Create admin account**.
2. Press **Ctrl+Shift+B**, then open http://localhost:5173.

You can also double-click `start.bat`. All API routes are listed at http://localhost:8000/docs.

## Run the tests

    cd backend
    .venv\Scripts\python -m pytest

Sample data: [Chinook database](https://github.com/lerocha/chinook-database) by Luis Rocha.
