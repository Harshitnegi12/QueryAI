# QueryAI

Ask a database questions in plain English. QueryAI writes the SQL, checks it, runs it on a
read-only music store database, and shows the result.

Live site: https://queryai-ten.vercel.app

## What it does

- **Ask:** answers as a table or chart, with the SQL and the result of the checks. Also a chart maker, sales map, table browser, history and reports.
- **Employees:** people sign up and an admin approves them. The joining date is the day of approval. Only admins can add, switch off or remove employees, and see the activity log.
- **Profile:** name, department, phone and photo. Employees see only their own photo, and admins see all.
- **ID card:** appears on the Profile page when all details are filled in, and downloads as a PDF or picture.
- **QR code on the card:** opens a public page that checks the account at that moment. It shows only name, department, employee ID and joining date.

Make ID cards on the live site. The QR code always points there (`LIVE_SITE` in `frontend/src/data/idCard.js`), so change that line if the address changes.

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

## Put it online with Vercel

`vercel.json` runs the website and the API as one free Vercel project. Accounts and history are saved on Turso, because Vercel keeps no files.

1. On turso.tech, make a database and a token for it with read and write access.
2. On vercel.com, choose **Add New > Project** and import this repository. Keep the root folder as it is.
3. Under **Environment Variables**, add these:

   | Name | Value |
   | --- | --- |
   | `TURSO_URL` | The database address, `libsql://...` |
   | `TURSO_TOKEN` | The database token |
   | `GEMINI_API_KEY` | The Gemini key |
   | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin. The password needs 8 or more characters |

4. Press **Deploy**. Colleagues use **Sign up**, and the admin approves them on the Employees page.

**Forgot the admin password?** Change `ADMIN_PASSWORD` in Vercel to one that was never used there, then redeploy. Only the password of `ADMIN_EMAIL` changes.

Every push to `main` puts the new version online. Each person can ask 30 questions a day and the whole team 120, see `backend/app/config.py`.

`render.yaml` and `Dockerfile` are a second choice: the same app on render.com, with **New > Blueprint**.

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

## Music data

`backend/data/music.sqlite` is the Chinook sample database with famous singers only: at least 50
old, 50 middle and 50 new Indian singers, and world stars. The songs are in
`backend/scripts/songs.txt`. After a change there, run in `backend`:

    .venv\Scripts\python -m scripts.make_music
    .venv\Scripts\python -m scripts.make_demo

The song list was written by hand and not checked against a source, so a detail can be wrong. The sales, and the lengths of the added songs, are sample
values. The original `chinook.sqlite` never changes. To use it again, set
`CHINOOK_PATH=data/chinook.sqlite` in `.env`.

Credit: [Chinook database](https://github.com/lerocha/chinook-database) by Luis Rocha. World map shapes from Natural Earth.
