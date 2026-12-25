# QueryAI

Ask a database questions in plain English. QueryAI writes the SQL, checks it, runs it on a
read-only copy of the Chinook music store database, and shows the result.

## Folders

- `backend`: Python and FastAPI. Login, employee activity, AI chat with its verifier, charts data, reports and database explorer.
- `frontend`: React and Tailwind CSS. All pages from the landing page to the admin area.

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

You can also double-click `start.bat`. Both serve the finished, fast site. While changing the frontend code, run `npm run dev` in `frontend` instead. All API routes are listed at http://localhost:8000/docs.

## Run the tests

    cd backend
    .venv\Scripts\python -m pytest

## Measure the AI

    cd backend
    .venv\Scripts\python -m accuracy.run

Asks the next 10 of 50 questions and shows how often the AI is right with and without the verifier. It needs the Gemini key and saves its progress.

A second database, an online shopping store with sample data, is switched off. To show it, set `SHOW_SHOP` in
`frontend/src/data/datasets.js` to `true`. Its data is made by `backend/scripts/make_shop.py`.

Credit: [Chinook database](https://github.com/lerocha/chinook-database) by Luis Rocha. World map shapes from Natural Earth.
