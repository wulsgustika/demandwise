@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Virtual environment belum dibuat. Pakai BUKA_DEMANDWISE.html saja untuk melihat tampilan web tanpa terminal.
  pause
  exit /b 1
)
start "" http://localhost:8000
".venv\Scripts\python.exe" server.py
pause
