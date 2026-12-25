@echo off
rem Double-click this file to start QueryAI. Close the two windows to stop it.
start "QueryAI backend" /D "%~dp0backend" cmd /k ".venv\Scripts\python -m uvicorn app.main:app --reload --reload-dir app"
start "QueryAI frontend" /D "%~dp0frontend" cmd /k "npm run dev -- --open"
