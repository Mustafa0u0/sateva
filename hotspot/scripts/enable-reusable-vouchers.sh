#!/usr/bin/env bash

set -euo pipefail

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $*${NC}"; }
warn() { echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARN: $*${NC}"; }
fatal() { echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $*${NC}" >&2; exit 1; }

[[ $EUID -eq 0 ]] || fatal "Run as root (needed for sqlite + nftables edits)"

ROOT_DIR=${HOTSPOT_DIR:-/opt/hotspot}
ENV_FILE=${ENV_FILE:-/opt/hotspot/.env}
AUTH_CONTROLLER="${ROOT_DIR}/server/controllers/authController.js"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MANAGE_SCRIPT="${SCRIPT_DIR}/manage-voucher-lifecycle.sh"

if [[ -f "${ENV_FILE}" ]]; then
  # shellcheck disable=SC1091
  source "${ENV_FILE}"
fi

DB_PATH=${DB_PATH:-${ROOT_DIR}/data/portal.db}
PM2_SERVICE=${PM2_SERVICE:-pm2-root.service}

[[ -f "${AUTH_CONTROLLER}" ]] || fatal "authController.js not found at ${AUTH_CONTROLLER}"
[[ -f "${DB_PATH}" ]] || fatal "Database not found at ${DB_PATH}"
command -v sqlite3 >/dev/null 2>&1 || fatal "sqlite3 is required but not installed"
command -v perl >/dev/null 2>&1 || fatal "perl is required but not installed"

BACKUP_DIR="${ROOT_DIR}/backups/reusable-voucher-$(date +%Y%m%d_%H%M%S)"
mkdir -p "${BACKUP_DIR}"
cp "${AUTH_CONTROLLER}" "${BACKUP_DIR}/authController.js.backup"
log "Backed up authController.js to ${BACKUP_DIR}"

log "Patching authController.js so vouchers stay reusable..."
# Allow vouchers unless disabled
if grep -q "v.status = \?" "${AUTH_CONTROLLER}"; then
  perl -0pi -e 's/WHERE v\.code = \? AND v\.status = \?/WHERE v.code = ? AND v.status != '\''disabled'\''/g' "${AUTH_CONTROLLER}"
fi
# Remove unused parameter
if grep -q "\[code, 'unused'\]" "${AUTH_CONTROLLER}"; then
  perl -0pi -e 's/\[code, '\''unused'\''\]/[code]/g' "${AUTH_CONTROLLER}"
fi
# Skip marking voucher as used
if grep -q "UPDATE vouchers SET status = \?, used_by_user_id = \?, used_at = CURRENT_TIMESTAMP" "${AUTH_CONTROLLER}"; then
  perl -0pi -e "s@    await database.run\(\n      'UPDATE vouchers SET status = \\?, used_by_user_id = \\?, used_at = CURRENT_TIMESTAMP WHERE id = \\?',\n      \\['used', user\\.id, voucher\\.id\\]\n    \);\n@    // Reusable vouchers: skip marking as used so code can be redeemed again\n    // await database.run(\n    //   'UPDATE vouchers SET status = ?, used_by_user_id = ?, used_at = CURRENT_TIMESTAMP WHERE id = ?',\n    //   ['used', user.id, voucher.id]\n    // );\n@g" "${AUTH_CONTROLLER}"
fi
# Flag in response for debugging
if ! grep -q "voucher_reusable" "${AUTH_CONTROLLER}"; then
  perl -0pi -e 's/(        bytes_quota: voucher\.bytes_quota,\n)/$1        voucher_reusable: true,\n/g' "${AUTH_CONTROLLER}"
fi

log "Updating database so existing vouchers reset to reusable state..."
sqlite3 "${DB_PATH}" <<'SQL'
CREATE TABLE IF NOT EXISTS voucher_usage_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  voucher_id INTEGER NOT NULL,
  user_id INTEGER,
  client_ip TEXT,
  session_id INTEGER,
  used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (voucher_id) REFERENCES vouchers (id),
  FOREIGN KEY (user_id) REFERENCES users (id),
  FOREIGN KEY (session_id) REFERENCES sessions (id)
);

UPDATE vouchers
SET status = 'unused',
    used_by_user_id = NULL,
    used_at = NULL
WHERE status = 'used'
  AND (expires_at IS NULL OR expires_at > datetime('now'));
SQL

log "Database updated. Vouchers now remain usable until expiry or quota."

if [[ -x "${MANAGE_SCRIPT}" ]]; then
  log "Re-syncing active sessions to ensure nftables reflects reusable policy..."
  "${MANAGE_SCRIPT}"
else
  warn "manage-voucher-lifecycle.sh not found/executable – run it manually to enforce quota/time."
fi

if systemctl list-unit-files | grep -q "${PM2_SERVICE}"; then
  log "Restarting ${PM2_SERVICE} so API uses the patched controller..."
  systemctl restart "${PM2_SERVICE}"
elif command -v pm2 >/dev/null 2>&1; then
  log "Restarting all pm2 apps..."
  pm2 restart all
else
  warn "PM2 service not detected. Restart your Node server manually to load the new voucher logic."
fi

cat <<SUMMARY

Summary:
  • authController.js patched to stop marking vouchers as used.
  • voucher_usage_history table ensured; all non-expired vouchers reset to 'unused'.
  • Active sessions re-authorized via manage-voucher-lifecycle (if available).
  • Portal service restarted so clients can redeem the same voucher until quota or expiry hits.

Test by redeeming the same voucher twice; it should work until the plan's data or time limit is exhausted.
SUMMARY
