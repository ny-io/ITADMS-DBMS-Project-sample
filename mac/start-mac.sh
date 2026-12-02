#!/usr/bin/env bash
set -e
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_DIR="$ROOT_DIR/backend"

echo "===================================================="
echo "  ITADMS - Travel & Accommodation DB (macOS)"
echo "===================================================="

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js not found. Install via Homebrew: brew install node"
  exit 1
fi

if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  echo "[1/3] Installing frontend dependencies..."
  (cd "$FRONTEND_DIR" && npm install)
fi

BACKEND_PID=""
cleanup() {
  if [ -n "$BACKEND_PID" ]; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

if [ -f "$BACKEND_DIR/package.json" ]; then
  if [ ! -d "$BACKEND_DIR/node_modules" ]; then
    echo "[2/3] Installing backend dependencies..."
    (cd "$BACKEND_DIR" && npm install)
  fi
  if [ -f "$BACKEND_DIR/.env" ]; then
    echo "[2/3] Starting Express + MySQL Backend on port 5000..."
    (cd "$BACKEND_DIR" && node server.js >/tmp/itadms-backend.log 2>&1) &
    BACKEND_PID=$!
  else
    echo "[INFO] backend/.env not found - Running with built-in In-Memory 3NF DB."
  fi
fi

echo "[3/3] Opening http://localhost:5173 and starting Vite..."
(sleep 2 && open "http://localhost:5173") &
cd "$FRONTEND_DIR" && npm run dev
