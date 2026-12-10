#!/usr/bin/env bash
# Stop a running DevPrep instance.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_FILE="$SCRIPT_DIR/logs/devprep.pid"

if [ ! -f "$PID_FILE" ]; then
  echo "DevPrep is not running (no PID file found)."
  exit 0
fi

PID=$(cat "$PID_FILE" 2>/dev/null || true)
if [ -z "$PID" ]; then
  rm -f "$PID_FILE"
  echo "DevPrep is not running."
  exit 0
fi

if kill -0 "$PID" 2>/dev/null; then
  kill "$PID"
  echo "DevPrep stopped (PID $PID)."
else
  echo "DevPrep process $PID is not running."
fi
rm -f "$PID_FILE"
