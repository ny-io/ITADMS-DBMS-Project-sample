$ErrorActionPreference = "Stop"
$androidDir = $PSScriptRoot
$root = Split-Path -Parent $androidDir
$frontend = Join-Path $root "frontend"
$wwwDir = Join-Path $androidDir "app\src\main\assets\www"

Write-Host "[1/2] Building optimized frontend bundle..." -ForegroundColor Cyan
Push-Location $frontend
npm run build
Pop-Location

Write-Host "[2/2] Syncing frontend/dist into Android assets/www..." -ForegroundColor Cyan
if (Test-Path $wwwDir) { Remove-Item -Recurse -Force $wwwDir }
New-Item -ItemType Directory -Force -Path $wwwDir | Out-Null
Copy-Item -Recurse -Force (Join-Path $frontend "dist\*") $wwwDir

Write-Host "Done! Open '$androidDir' in Android Studio to run or build APK." -ForegroundColor Green
