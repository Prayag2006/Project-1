@echo off
title Trinethra - Supervisor Feedback Analyzer
echo ===================================================
echo   DeepThought - Supervisor Feedback Analyzer (Trinethra)
echo ===================================================
echo.

REM Set environment variable for Ollama models on D drive
set OLLAMA_MODELS=D:\Ollama\models

REM Check if Ollama is running, if not start it
tasklist /fi "imagename eq ollama.exe" | findstr /i "ollama.exe" >nul
if errorlevel 1 (
    echo Starting Ollama background engine...
    start /min "" "D:\Ollama\ollama.exe" serve
    echo Waiting for Ollama engine to initialize...
    timeout /t 5 >nul
) else (
    echo Ollama engine is already running.
)

echo [1/3] Starting Express Backend Server on port 5000...
start cmd /k "cd backend && title Trinethra Backend && set OLLAMA_MODELS=D:\Ollama\models&& npm start"

echo [2/3] Starting React Vite Frontend on port 5173...
start cmd /k "cd frontend && title Trinethra Frontend && npm run dev"

echo.
echo ===================================================
echo   Application started successfully!
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:5000
echo ===================================================
echo.
pause

