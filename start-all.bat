@echo off
echo ================================================
echo   CoreInventory AI Intelligence Layer Startup
echo ================================================
echo.

echo [1/3] Starting Python AI Service (port 8000)...
start "AI Service" cmd /k "cd /d %~dp0ai-service && uvicorn main:app --host 127.0.0.1 --port 8000 --reload"

timeout /t 3 /nobreak >nul

echo [2/3] Starting Node.js Backend (port 5000)...
start "Node Backend" cmd /k "cd /d %~dp0backend && npm run dev"

timeout /t 2 /nobreak >nul

echo [3/3] Starting React Frontend (port 5173)...
start "React Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ================================================
echo   All services started!
echo   Frontend:   http://localhost:5173
echo   Backend:    http://localhost:5000
echo   AI Service: http://127.0.0.1:8000
echo   AI Docs:    http://127.0.0.1:8000/docs
echo ================================================
echo.
pause
