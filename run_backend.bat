@echo off
echo Starting ReturnIQ FastAPI Backend on port 8000...
python -m uvicorn backend.main:app --reload --port 8000
pause
