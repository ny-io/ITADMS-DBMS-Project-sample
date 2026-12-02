# ITADMS — macOS Edition (Apple Silicon & Intel)

## Quick Start (Web Mode)
1. Open Terminal in this folder and grant execute permission once:
   ```bash
   chmod +x start-mac.command start-mac.sh
   ```
2. Double-click **`start-mac.command`** in Finder (or run `./start-mac.sh` in Terminal).
   - Supports Apple Silicon (`/opt/homebrew/bin`) and Intel Macs (`/usr/local/bin`).
   - Installs dependencies automatically if `node_modules` is missing.
   - Starts `backend/server.js` if `backend/.env` is configured, then launches the frontend at `http://localhost:5173`.
   - Use **`⌘ + Enter`** inside SQL Studio & DB to run SQL queries on macOS.

## Native macOS App Mode (`.dmg` / Electron)
To run as a native macOS window or build a universal `.dmg` (Apple Silicon + Intel):
```bash
cd mac
npm install
npm start         # Launch macOS app window
npm run dist:mac  # Build Universal .dmg & .zip
```
