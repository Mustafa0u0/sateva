#!/usr/bin/env bash

set -euo pipefail

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $*${NC}"; }
warn() { echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARN: $*${NC}"; }
fatal() { echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $*${NC}" >&2; exit 1; }

[[ $EUID -eq 0 ]] || fatal "Run as root so we can edit the production database"

HOTSPOT_DIR=${HOTSPOT_DIR:-/opt/hotspot}
ENV_FILE=${ENV_FILE:-${HOTSPOT_DIR}/.env}

if [[ -f "${ENV_FILE}" ]]; then
  # shellcheck disable=SC1091
  source "${ENV_FILE}"
fi

DB_PATH=${DB_PATH:-${HOTSPOT_DIR}/data/portal.db}
PM2_SERVICE=${PM2_SERVICE:-pm2-root.service}

command -v sqlite3 >/dev/null 2>&1 || fatal "sqlite3 is required"
[[ -f "${DB_PATH}" ]] || fatal "Database not found at ${DB_PATH}"

ensure_column() {
  local table="$1"
  local column="$2"
  local type_sql="$3"
  if ! sqlite3 "${DB_PATH}" "PRAGMA table_info(${table});" | awk -F'|' '{print $2}' | grep -qx "${column}"; then
    log "Adding ${column} column to ${table}"
    sqlite3 "${DB_PATH}" "ALTER TABLE ${table} ADD COLUMN ${column} ${type_sql};"
  else
    log "${table}.${column} already exists"
  fi
}

log "Ensuring voucher tables are ready for remaining-time tracking..."

sqlite3 "${DB_PATH}" <<'SQL'
CREATE TABLE IF NOT EXISTS voucher_usage_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  voucher_id INTEGER NOT NULL,
  user_id INTEGER,
  client_ip TEXT,
  session_id INTEGER,
  used_seconds INTEGER DEFAULT 0,
  ended_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (voucher_id) REFERENCES vouchers (id),
  FOREIGN KEY (user_id) REFERENCES users (id),
  FOREIGN KEY (session_id) REFERENCES sessions (id)
);
SQL

ensure_column "vouchers" "remaining_seconds" "INTEGER"
ensure_column "vouchers" "remaining_bytes" "INTEGER"
ensure_column "voucher_usage_history" "used_seconds" "INTEGER DEFAULT 0"
ensure_column "voucher_usage_history" "used_bytes" "INTEGER DEFAULT 0"
ensure_column "voucher_usage_history" "ended_at" "DATETIME"
ensure_column "sessions" "voucher_id" "INTEGER"
ensure_column "sessions" "bytes_quota" "INTEGER"
ensure_column "sessions" "wg_rx_start" "INTEGER"
ensure_column "sessions" "wg_tx_start" "INTEGER"

log "Initializing remaining_seconds for vouchers without a value..."
sqlite3 "${DB_PATH}" <<'SQL'
UPDATE vouchers
SET remaining_seconds = (
  SELECT validity_seconds FROM plans WHERE plans.id = vouchers.plan_id
)
WHERE remaining_seconds IS NULL;
SQL

log "Initializing remaining_bytes for vouchers without a value..."
sqlite3 "${DB_PATH}" <<'SQL'
UPDATE vouchers
SET remaining_bytes = (
  SELECT bytes_quota FROM plans WHERE plans.id = vouchers.plan_id
)
WHERE remaining_bytes IS NULL;
SQL

log "Setting session-specific byte quotas where missing..."
sqlite3 "${DB_PATH}" <<'SQL'
UPDATE sessions
SET bytes_quota = (
  SELECT bytes_quota FROM plans WHERE plans.id = sessions.plan_id
)
WHERE bytes_quota IS NULL;
SQL

log "Seeding WireGuard baselines for existing sessions..."
sqlite3 "${DB_PATH}" <<'SQL'
UPDATE sessions
SET wg_rx_start = COALESCE(wg_rx_start, 0),
    wg_tx_start = COALESCE(wg_tx_start, 0)
WHERE wg_rx_start IS NULL OR wg_tx_start IS NULL;
SQL

log "Database prepared. Restarting portal API so new logic takes effect..."

if systemctl list-unit-files | grep -q "${PM2_SERVICE}"; then
  systemctl restart "${PM2_SERVICE}"
elif command -v pm2 >/dev/null 2>&1; then
  pm2 restart all
else
  warn "PM2 service not detected. Restart your Node process manually."
fi

log "Voucher remaining-time tracking enabled."
