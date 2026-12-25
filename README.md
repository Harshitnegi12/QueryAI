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

## Themes

The Themes button at the top right switches between Classic, Bento, Sky and Desk. The choice is saved with the account. Each theme is one folder in `frontend/src/designs`.

## Table search with Pinecone (optional)

Put a free key from pinecone.io in `backend/.env` as `PINECONE_API_KEY`, then run once:

    cd backend
    .venv\Scripts\python -m scripts.fill_pinecone

Without a key, the AI reads the descriptions of all tables.

## Put it online

The website and the API run as one free server on Render. Accounts and history are saved on Turso, because the free server forgets its files.

1. On turso.tech, make a database and a token for it with read and write access.
2. On render.com, choose **New > Blueprint** and connect this repository. Render reads `render.yaml`.
3. Fill in the values Render asks for: the Turso address and token, the Gemini key, and the name, email and password of the first admin (8 or more characters).
4. Press **Deploy Blueprint**. Colleagues use **Sign up**, and the admin approves them on the Employees page.

The free server sleeps after 15 minutes without visitors, so the next visit takes about a minute.

## Run the tests

    cd backend
    .venv\Scripts\python -m pytest

Set `TEST_TURSO=1` to run the same tests on the online database code.

## Measure the AI

    cd backend
    .venv\Scripts\python -m accuracy.run

Asks the next 10 of 50 questions and shows how often the AI is right with and without the verifier. It needs the Gemini key and saves its progress.

A second database, an online shopping store with sample data, is switched off. To show it, set `SHOW_SHOP` in
`frontend/src/data/datasets.js` to `true`. Its data is made by `backend/scripts/make_shop.py`.

Credit: [Chinook database](https://github.com/lerocha/chinook-database) by Luis Rocha. World map shapes from Natural Earth.
