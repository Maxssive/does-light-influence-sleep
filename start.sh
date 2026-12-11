#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "Ensuring MariaDB is running..."
brew services start mariadb >/dev/null 2>&1 || true

echo "Starting capstone server on http://localhost:3000 ..."
node server.js &
SERVER_PID=$!

cleanup() {
  echo ""
  echo "Stopping server..."
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT

sleep 1

if command -v cloudflared >/dev/null 2>&1; then
  echo "Starting public presentation tunnel via cloudflared (Ctrl+C to stop)..."
  cloudflared tunnel --url http://127.0.0.1:3000
elif command -v ssh >/dev/null 2>&1; then
  echo "Starting public presentation tunnel via localhost.run (Ctrl+C to stop)..."
  ssh -T -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -R 80:127.0.0.1:3000 nokey@localhost.run
else
  echo "Site is running locally at http://localhost:3000"
  wait "$SERVER_PID"
fi
