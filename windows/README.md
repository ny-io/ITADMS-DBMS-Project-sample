# ITADMS — Windows Edition

## Quick Start (Web Mode)
Double-click **`start-windows.bat`** (or run `./start-windows.ps1` in PowerShell).
- Automatically checks Node.js and installs missing `node_modules`.
- Starts the Express/MySQL backend on port `5000` if `backend/.env` exists.
- Starts the Vite frontend and opens `http://localhost:5173`.
- Works offline out of the box with the built-in 16-table In-Memory 3NF Relational DB covering all 36 States & Union Territories.

## Desktop App Mode (`.exe` / Electron)
To run or package as a standalone Windows desktop app:
```powershell
cd windows
npm install
npm start         # Launch desktop window
npm run dist:win  # Build Windows NSIS installer & Portable .exe
```
