#!/usr/bin/env bash
# DevPrep launcher — starts the production server and opens the browser.
# Place this script's parent directory (or the .app wrapper) wherever you like.
# It resolves the repo location from the script's own path.
set -euo pipefail

# Finder does not inherit the terminal's Homebrew PATH.
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PORT="${DEVPREP_PORT:-4173}"
LOG_DIR="$REPO_DIR/launcher/logs"
LOG_FILE="$LOG_DIR/devprep-$(date +%Y%m%d).log"
PID_FILE="$LOG_DIR/devprep.pid"

mkdir -p "$LOG_DIR"

log() { echo "[$(date '+%H:%M:%S')] $*" | tee -a "$LOG_FILE"; }

# ── Already running? ──────────────────────────────────────────
if [ -f "$PID_FILE" ]; then
  OLD_PID=$(cat "$PID_FILE" 2>/dev/null || true)
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    log "DevPrep already running (PID $OLD_PID). Opening browser."
    open "http://localhost:$PORT"
    exit 0
  fi
  rm -f "$PID_FILE"
fi

# ── Port check ────────────────────────────────────────────────
if lsof -i :"$PORT" -sTCP:LISTEN -t >/dev/null 2>&1; then
  OCCUPANT=$(lsof -i :"$PORT" -sTCP:LISTEN -t 2>/dev/null | head -1)
  log "ERROR: Port $PORT is already in use by PID $OCCUPANT."
  log "Set DEVPREP_PORT to use a different port, or stop the other process."
  osascript -e "display dialog \"Port $PORT is in use by another process (PID $OCCUPANT).\\n\\nSet DEVPREP_PORT=XXXX to use a different port.\" with title \"DevPrep\" buttons {\"OK\"} default button 1 with icon caution" 2>/dev/null || true
  exit 1
fi

# ── Dependency check ──────────────────────────────────────────
check_dep() {
  if ! command -v "$1" >/dev/null 2>&1; then
    log "ERROR: Required dependency '$1' not found."
    osascript -e "display dialog \"DevPrep requires '$1' but it was not found.\\n\\nInstall it and try again.\" with title \"DevPrep\" buttons {\"OK\"} default button 1 with icon stop" 2>/dev/null || true
    exit 1
  fi
}
check_dep node
check_dep npm

cd "$REPO_DIR"

# ── Build if needed ───────────────────────────────────────────
if [ ! -d "build" ] && [ ! -d ".svelte-kit/output" ]; then
  log "No production build found. Building..."
  npm run build >> "$LOG_FILE" 2>&1
  log "Build complete."
fi

# ── Start server ──────────────────────────────────────────────
log "Starting DevPrep on port $PORT..."
npm run preview -- --port "$PORT" >> "$LOG_FILE" 2>&1 &
SERVER_PID=$!
echo "$SERVER_PID" > "$PID_FILE"

# Wait for server readiness (up to 15 seconds)
TRIES=0
while [ $TRIES -lt 30 ]; do
  if curl -s -o /dev/null "http://localhost:$PORT" 2>/dev/null; then
    log "DevPrep ready at http://localhost:$PORT"
    open "http://localhost:$PORT"
    exit 0
  fi
  # Check if process died
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    log "ERROR: Server process exited unexpectedly. Check $LOG_FILE"
    rm -f "$PID_FILE"
    osascript -e "display dialog \"DevPrep failed to start.\\n\\nCheck the log at:\\n$LOG_FILE\" with title \"DevPrep\" buttons {\"OK\"} default button 1 with icon stop" 2>/dev/null || true
    exit 1
  fi
  sleep 0.5
  TRIES=$((TRIES + 1))
done

log "ERROR: Server did not become ready within 15 seconds."
kill "$SERVER_PID" 2>/dev/null || true
rm -f "$PID_FILE"
exit 1
