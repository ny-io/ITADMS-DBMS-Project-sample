$ErrorActionPreference = "Stop"
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "  ITADMS - Travel & Accommodation DB (Windows)" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js not found. Install from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

$root = Split-Path -Parent $PSScriptRoot
$frontend = Join-Path $root "frontend"
$backend = Join-Path $root "backend"

if (-not (Test-Path (Join-Path $frontend "node_modules"))) {
    Write-Host "[1/3] Installing frontend dependencies..." -ForegroundColor Yellow
    Push-Location $frontend; npm install; Pop-Location
}

if (Test-Path (Join-Path $backend "package.json")) {
    if (-not (Test-Path (Join-Path $backend "node_modules"))) {
        Write-Host "[2/3] Installing backend dependencies..." -ForegroundColor Yellow
        Push-Location $backend; npm install; Pop-Location
    }
    if (Test-Path (Join-Path $backend ".env")) {
        Write-Host "[2/3] Starting backend server in background..." -ForegroundColor Green
        Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $backend -WindowStyle Minimized
    } else {
        Write-Host "[INFO] Running with built-in In-Memory 3NF DB (backend/.env not configured)." -ForegroundColor Gray
    }
}

Write-Host "[3/3] Opening http://localhost:5173 and starting Vite..." -ForegroundColor Green
Start-Process "http://localhost:5173"
Push-Location $frontend
npm run dev
Pop-Location
