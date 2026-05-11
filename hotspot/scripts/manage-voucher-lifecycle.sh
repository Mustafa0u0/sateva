#!/usr/bin/env bash

set -euo pipefail

# Voucher lifecycle guardian
# Keeps vouchers usable until time or data limits are truly exhausted.

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()   { echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $*${NC}"; }
warn()  { echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARN: $*${NC}"; }
fatal() { echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $*${NC}" >&2; exit 1; }

[[ $EUID -eq 0 ]] || fatal "Run as root so we can touch nftables and the database"

if [ -f /opt/hotspot/.env ]; then
  # shellcheck disable=SC1091
  source /opt/hotspot/.env
fi

DB_PATH=${DB_PATH:-/opt/hotspot/data/portal.db}
SQLITE_BIN=${SQLITE_BIN:-sqlite3}
NFT_TABLE=${NFT_TABLE:-portal}
NFT_AUTH_SET=${NFT_AUTH_SET:-authed}
MAX_TTL_SECONDS=${MAX_TTL_SECONDS:-43200} # 12h cap for nft timeouts to keep table small

command -v "${SQLITE_BIN}" >/dev/null 2>&1 || fatal "sqlite3 not found"
command -v nft >/dev/null 2>&1 || fatal "nft command missing"
[ -f "${DB_PATH}" ] || fatal "Database ${DB_PATH} not found"

expire_session() {
  local session_id=$1 client_ip=$2 voucher_id=$3 voucher_code=$4 reason=$5
  log "Expiring session ${session_id} for ${client_ip} (voucher ${voucher_code}) because ${reason}"
  "${SQLITE_BIN}" "${DB_PATH}" <<SQL
UPDATE sessions SET status='expired' WHERE id=${session_id};
UPDATE vouchers SET status='disabled' WHERE id=${voucher_id};
SQL

  nft delete element inet "${NFT_TABLE}" "${NFT_AUTH_SET}" "{ ${client_ip} }" 2>/dev/null || true
}

authorize_session() {
  local client_ip=$1 ttl=$2
  (( ttl <= 0 )) && return
  local capped_ttl=$ttl
  if (( capped_ttl > MAX_TTL_SECONDS )); then
    capped_ttl=${MAX_TTL_SECONDS}
  fi
  nft add element inet "${NFT_TABLE}" "${NFT_AUTH_SET}" "{ ${client_ip} timeout ${capped_ttl}s }" 2>/dev/null || {
    nft delete element inet "${NFT_TABLE}" "${NFT_AUTH_SET}" "{ ${client_ip} }" 2>/dev/null || true
    nft add element inet "${NFT_TABLE}" "${NFT_AUTH_SET}" "{ ${client_ip} timeout ${capped_ttl}s }"
  }
  log "Ensured ${client_ip} stays authorized for another ${capped_ttl}s"
}

SQL_GET_ACTIVE=$(cat <<'SQL'
SELECT 
  s.id,
  s.client_ip,
  IFNULL(s.bytes_used, 0),
  IFNULL(COALESCE(s.bytes_quota, p.bytes_quota), ''),
  v.id,
  v.code,
  CAST(strftime('%s', s.expires_at) - strftime('%s','now') AS INTEGER) AS seconds_left
FROM sessions s
JOIN plans p ON s.plan_id = p.id
JOIN vouchers v ON s.voucher_id = v.id
WHERE s.status = 'active'
  AND v.status != 'disabled';
SQL
)

active_sessions=$("${SQLITE_BIN}" -separator '|' -batch "${DB_PATH}" "${SQL_GET_ACTIVE}")

if [[ -z "${active_sessions}" ]]; then
  log "No active sessions found. Nothing to do."
  exit 0
fi

count_total=0
count_expired_time=0
count_expired_quota=0
count_authorized=0

while IFS='|' read -r session_id client_ip bytes_used bytes_quota voucher_id voucher_code seconds_left; do
  (( ++count_total ))
  bytes_used=${bytes_used:-0}
  bytes_quota=${bytes_quota:-}
  seconds_left=${seconds_left:-0}

  if [[ -n "${bytes_quota}" && "${bytes_quota}" != "0" ]]; then
    if (( bytes_used >= bytes_quota )); then
      expire_session "${session_id}" "${client_ip}" "${voucher_id}" "${voucher_code}" "data quota reached (${bytes_used}/${bytes_quota} bytes)"
      (( ++count_expired_quota ))
      continue
    fi
  fi

  if (( seconds_left <= 0 )); then
    expire_session "${session_id}" "${client_ip}" "${voucher_id}" "${voucher_code}" "validity time ended"
    (( ++count_expired_time ))
    continue
  fi

  authorize_session "${client_ip}" "${seconds_left}"
  (( ++count_authorized ))
done <<< "${active_sessions}"

cat <<SUMMARY

Summary:
  Active sessions checked : ${count_total}
  Sessions re-authorized  : ${count_authorized}
  Expired (time)          : ${count_expired_time}
  Expired (data)          : ${count_expired_quota}

Done. Vouchers now stay alive until either validity time or data quota is fully consumed.
SUMMARY
