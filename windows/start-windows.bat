@echo off
title ITADMS - Windows Launcher
echo ====================================================
echo   ITADMS - Travel & Accommodation DB (Windows)
echo ====================================================

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed. Please install Node.js LTS from https://nodejs.org/
    pause
    exit /b 1
)

pushd "%~dp0..\frontend"
if not exist "node_modules" (
    echo [1/3] Installing frontend dependencies...
    call npm install
)

if exist "..\backend\package.json" (
    pushd "..\backend"
    if not exist "node_modules" (
        echo [2/3] Installing backend dependencies...
        call npm install
    )
    if exist ".env" (
        echo [2/3] Starting Express + MySQL Backend on port 5000...
        start "ITADMS Backend" /min cmd /c "node server.js"
    ) else (
        echo [INFO] backend\.env not found - Frontend will run cleanly in In-Memory 3NF mode.
    )
    popd
)

echo [3/3] Starting ITADMS Frontend on http://localhost:5173 ...
start "" "http://localhost:5173"
call npm run dev
popd
