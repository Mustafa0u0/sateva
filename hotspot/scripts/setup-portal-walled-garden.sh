#!/usr/bin/env bash

set -euo pipefail

# Portal walled garden bootstrapper.
# Locks clients to the portal until voucher redemption runs `portal-auth <ip>`.

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $*${NC}"; }
warn() { echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARN: $*${NC}"; }
fatal() { echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $*${NC}" >&2; exit 1; }

[[ $EUID -eq 0 ]] || fatal "Run as root (sudo $0)"

WG_IFACE=${WG_IFACE:-wg0}
PORTAL_IP=${PORTAL_IP:-10.200.0.1}
PORTAL_CIDR=${PORTAL_CIDR:-10.200.0.0/24}
PORTAL_TCP_PORTS=${PORTAL_TCP_PORTS:-"80 443 3001"}
PORTAL_DNS_TARGETS=${PORTAL_DNS_TARGETS:-"10.200.0.1 8.8.8.8 8.8.4.4 1.1.1.1"}
PORTAL_EXTRA_DESTS=${PORTAL_EXTRA_DESTS:-""}
PORTAL_EXTRA_PORTS=${PORTAL_EXTRA_PORTS:-""}
WAN_IFACE=${WAN_IFACE:-}
NFT_TABLE=${NFT_TABLE:-portal}
AUTH_MARK=${AUTH_MARK:-0x42}
AUTH_TIMEOUT=${AUTH_TIMEOUT:-24h}
NFT_DIR=/etc/nftables.d
NFT_FILE=${NFT_DIR}/portal.nft
SYSCTL_FILE=/etc/sysctl.d/90-portal-hotspot.conf
AUTH_SCRIPT=/usr/local/bin/portal-auth
REVOKE_SCRIPT=/usr/local/bin/portal-revoke
STATUS_SCRIPT=/usr/local/bin/portal-status

command -v ip >/dev/null 2>&1 || fatal "iproute2 is required"
if ! command -v nft >/dev/null 2>&1; then
    log "Installing nftables..."
    apt-get update -qq
    apt-get install -y nftables >/dev/null
fi

detect_wan_iface() {
    if [[ -n "${WAN_IFACE}" ]]; then
        log "Using WAN_IFACE from env: ${WAN_IFACE}"
        return
    fi
    local route
    if ! route=$(ip route get 8.8.8.8 2>/dev/null); then
        fatal "Unable to detect WAN interface automatically; set WAN_IFACE env var"
    fi
    WAN_IFACE=$(awk '/ dev / {for (i=1; i<=NF; i++) if ($i=="dev") {print $(i+1); exit}}' <<<"${route}")
    [[ -n "${WAN_IFACE}" ]] || fatal "Failed to parse WAN interface from routing table"
    log "Detected WAN interface: ${WAN_IFACE}"
}

enable_forwarding() {
    log "Enabling IPv4 forwarding..."
    mkdir -p "$(dirname "${SYSCTL_FILE}")"
    cat > "${SYSCTL_FILE}" <<EOF
net.ipv4.ip_forward = 1
EOF
    sysctl -q -p "${SYSCTL_FILE}"
}

format_list() {
    local raw="$1"
    raw=${raw//,/ }
    raw=${raw//$'\n'/ }
    raw=${raw//$'\r'/ }
    raw=$(echo "${raw}" | xargs) || true
    echo "${raw// /, }"
}

write_nft_rules() {
    local ports dns extra_dests extra_ports extra_set_block="" extra_rule_block=""
    ports=$(format_list "${PORTAL_TCP_PORTS}")
    dns=$(format_list "${PORTAL_DNS_TARGETS}")
    extra_dests=$(format_list "${PORTAL_EXTRA_DESTS}")

    if [[ -n "${extra_dests}" ]]; then
        local extra_ports_input="${PORTAL_EXTRA_PORTS:-${PORTAL_TCP_PORTS}}"
        extra_ports=$(format_list "${extra_ports_input}")
        extra_set_block=$(cat <<EXTRA
    set portal_extra_destinations {
        type ipv4_addr
        elements = { ${extra_dests} }
    }

    set portal_extra_ports {
        type inet_service
        elements = { ${extra_ports} }
    }

EXTRA
)
        extra_rule_block=$(cat <<EXTRA
        ip saddr ${PORTAL_CIDR} ip daddr @portal_extra_destinations tcp dport @portal_extra_ports accept
EXTRA
)
    fi

    mkdir -p "${NFT_DIR}"
    if [[ -f "${NFT_FILE}" ]]; then
        cp "${NFT_FILE}" "${NFT_FILE}.$(date +%s).bak"
        warn "Existing ${NFT_FILE} backed up"
    fi

    cat > "${NFT_FILE}" <<EOF
flush table inet ${NFT_TABLE}
table inet ${NFT_TABLE} {
    set authed {
        type ipv4_addr
        timeout ${AUTH_TIMEOUT}
    }

    set portal_ports {
        type inet_service
        elements = { ${ports} }
    }

    set portal_dns {
        type ipv4_addr
        elements = { ${dns} }
    }

${extra_set_block}
    chain preroute {
        type filter hook prerouting priority filter; policy accept;
        iifname != "${WG_IFACE}" return
        ct state established,related accept
        ip saddr @authed meta mark set ${AUTH_MARK} accept
        ip saddr ${PORTAL_CIDR} ip daddr ${PORTAL_IP} tcp dport @portal_ports accept
        ip saddr ${PORTAL_CIDR} ip daddr @portal_dns udp dport 53 accept
        ip saddr ${PORTAL_CIDR} ip daddr @portal_dns tcp dport 53 accept
${extra_rule_block}
        log prefix "portal-blocked: " level info drop
    }

    chain forward {
        type filter hook forward priority filter; policy drop;
        ct state established,related accept
        meta mark ${AUTH_MARK} accept
        iifname "${WG_IFACE}" ip saddr ${PORTAL_CIDR} ip daddr ${PORTAL_IP} accept
    }

    chain postroute {
        type nat hook postrouting priority srcnat; policy accept;
        oifname "${WAN_IFACE}" meta mark ${AUTH_MARK} masquerade comment "Full internet after voucher"
    }
}
EOF

    if [[ ! -f /etc/nftables.conf ]]; then
        echo '#!/usr/sbin/nft -f' > /etc/nftables.conf
    fi
    if ! grep -q '/etc/nftables.d/\*.nft' /etc/nftables.conf; then
        echo 'include "/etc/nftables.d/*.nft"' >> /etc/nftables.conf
    fi

    log "Applying nftable ${NFT_TABLE}..."
    nft -f "${NFT_FILE}"
    systemctl enable --now nftables >/dev/null 2>&1 || true
}

write_helper_scripts() {
    cat > "${AUTH_SCRIPT}" <<EOF
#!/usr/bin/env bash
set -euo pipefail
if [[ \$# -ne 1 ]]; then
    echo "Usage: $(basename "${AUTH_SCRIPT}") <client-ip>" >&2
    exit 1
fi
ip=\$1
nft add element inet ${NFT_TABLE} authed { \$ip } 2>/dev/null || {
    nft delete element inet ${NFT_TABLE} authed { \$ip } 2>/dev/null || true
    nft add element inet ${NFT_TABLE} authed { \$ip }
}
echo "Client \$ip now has full internet access (timeout ${AUTH_TIMEOUT})."
EOF

    cat > "${REVOKE_SCRIPT}" <<EOF
#!/usr/bin/env bash
set -euo pipefail
if [[ \$# -ne 1 ]]; then
    echo "Usage: $(basename "${REVOKE_SCRIPT}") <client-ip>" >&2
    exit 1
fi
nft delete element inet ${NFT_TABLE} authed { \$1 } 2>/dev/null || true
echo "Client \$1 reverted to portal-only access."
EOF

    cat > "${STATUS_SCRIPT}" <<EOF
#!/usr/bin/env bash
set -euo pipefail
echo "Authenticated clients:"
nft list set inet ${NFT_TABLE} authed 2>/dev/null || echo "  (none)"
EOF

    chmod +x "${AUTH_SCRIPT}" "${REVOKE_SCRIPT}" "${STATUS_SCRIPT}"
    log "Helper scripts installed:"
    log "  - ${AUTH_SCRIPT} <ip>    # run after voucher redemption"
    log "  - ${REVOKE_SCRIPT} <ip>  # force user back to captive portal"
    log "  - ${STATUS_SCRIPT}       # view full-access clients"
}

main() {
    detect_wan_iface
    enable_forwarding
    write_nft_rules
    write_helper_scripts
    log "Walled garden ready. New clients stay on portal until you run: ${AUTH_SCRIPT} <ip>"
}

main "$@"
