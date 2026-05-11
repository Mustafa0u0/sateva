#!/usr/bin/env bash

set -euo pipefail

FIX_SCRIPT="${FIX_SCRIPT:-/opt/hotspot/scripts/fix-network-access-control.sh}"
INTERVAL_SECONDS="${INTERVAL_SECONDS:-2}"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}

if [[ $EUID -ne 0 ]]; then
  echo "This watcher must run as root."
  exit 1
fi

if [[ ! -x "${FIX_SCRIPT}" ]]; then
  echo "Fix script not executable at ${FIX_SCRIPT}"
  exit 1
fi

log "Starting continuous network access fix loop (every ${INTERVAL_SECONDS}s)..."

while true; do
  if "${FIX_SCRIPT}"; then
    log "Fix run completed successfully."
  else
    log "Fix script exited with error."
  fi
  sleep "${INTERVAL_SECONDS}"
done
