#!/usr/bin/env bash

set -euo pipefail

# Comprehensive session repair helper.
# Invoked automatically by authController after voucher redemption.

PROJECT_ROOT=${HOTSPOT_DIR:-/opt/hotspot}
SCRIPTS_DIR="${PROJECT_ROOT}/scripts"
MANAGE_SCRIPT="${SCRIPTS_DIR}/manage-voucher-lifecycle.sh"
NAC_SCRIPT="${SCRIPTS_DIR}/fix-network-access-control.sh"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

if [[ $EUID -ne 0 ]]; then
  log "This script must run as root."
  exit 1
fi

cd "${PROJECT_ROOT}"

if [[ -x "${MANAGE_SCRIPT}" ]]; then
  log "Running voucher lifecycle reconciliation..."
  "${MANAGE_SCRIPT}"
else
  log "Warning: ${MANAGE_SCRIPT} missing or not executable."
fi

if [[ -x "${NAC_SCRIPT}" ]]; then
  log "Re-enforcing network access control..."
  "${NAC_SCRIPT}" >/dev/null || true
else
  log "Warning: ${NAC_SCRIPT} missing or not executable."
fi

log "Session repair run complete."
