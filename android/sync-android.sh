#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
FRONTEND_DIR="$ROOT_DIR/frontend"
WWW_DIR="$SCRIPT_DIR/app/src/main/assets/www"

echo "[1/2] Building optimized frontend bundle..."
(cd "$FRONTEND_DIR" && npm run build)

echo "[2/2] Syncing frontend/dist into Android assets/www..."
rm -rf "$WWW_DIR"
mkdir -p "$WWW_DIR"
cp -R "$FRONTEND_DIR/dist/"* "$WWW_DIR/"
echo "Done! Open '$SCRIPT_DIR' in Android Studio to build or run."
