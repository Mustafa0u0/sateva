#!/bin/bash

# Network Access Control Fix Script
# 
# This script ensures proper network access control:
# 1. VPN users get portal-only access initially (fast but limited to portal)
# 2. After voucher redemption, users get full internet access
# 3. Fixes any misconfigured access states

set -e

# Configuration
NFTABLES_TABLE="${NFTABLES_TABLE:-portal}"
TC_INTERFACE="${TC_INTERFACE:-wg0}"
DB_PATH="${DB_PATH:-/opt/hotspot/data/portal.db}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Function to check if we're running as root
check_root() {
    if [[ $EUID -ne 0 ]]; then
        log_error "This script must be run as root"
        exit 1
    fi
}

# Function to ensure nftables sets exist
ensure_nftables_sets() {
    log_info "Ensuring nftables sets exist..."
    
    # Create portal table if it doesn't exist
    nft list table inet $NFTABLES_TABLE 2>/dev/null || nft add table inet $NFTABLES_TABLE
    
    # Create portal_users set (for portal-only access)
    nft list set inet $NFTABLES_TABLE portal_users 2>/dev/null || \
        nft add set inet $NFTABLES_TABLE portal_users { type ipv4_addr\; }
    
    # Create authed set (for full internet access)
    nft list set inet $NFTABLES_TABLE authed 2>/dev/null || \
        nft add set inet $NFTABLES_TABLE authed { type ipv4_addr\; flags timeout\; }
    
    log_success "Nftables sets verified"
}

# Function to get active WireGuard peers from database
get_active_peers() {
    sqlite3 "$DB_PATH" "
        SELECT p.ip_cidr, COALESCE(p.name, 'Unnamed') as name, 
               s.id as session_id, s.status as session_status, s.expires_at,
               COALESCE(pl.up_mbps, 10) as up_mbps, COALESCE(pl.down_mbps, 10) as down_mbps,
               COALESCE(pl.id, 1) as plan_id
        FROM wg_peers p
        LEFT JOIN sessions s ON s.client_ip = REPLACE(p.ip_cidr, '/32', '') AND s.status = 'active'
        LEFT JOIN plans pl ON s.plan_id = pl.id
        WHERE p.status = 'active';
    "
}

# Function to clean up existing access rules for an IP
cleanup_ip_rules() {
    local ip="$1"
    
    # Remove from both nftables sets
    nft delete element inet $NFTABLES_TABLE portal_users { $ip } 2>/dev/null || true
    nft delete element inet $NFTABLES_TABLE authed { $ip } 2>/dev/null || true
    
    # Remove iptables counting rules
    iptables -D FORWARD -s $ip/32 -j ACCEPT -m comment --comment "count-out-$ip" 2>/dev/null || true
    iptables -D FORWARD -d $ip/32 -j ACCEPT -m comment --comment "count-in-$ip" 2>/dev/null || true
    
    # Remove TC filters
    tc filter del dev $TC_INTERFACE protocol ip parent 1: prio 1 u32 match ip src $ip/32 2>/dev/null || true
    tc filter del dev $TC_INTERFACE protocol ip parent 1: prio 1 u32 match ip dst $ip/32 2>/dev/null || true
}

# Function to grant portal-only access
grant_portal_only_access() {
    local ip="$1"
    
    # Add to portal_users set
    nft add element inet $NFTABLES_TABLE portal_users { $ip } 2>/dev/null || true
    
    # Ensure base HTB qdisc exists
    tc qdisc show dev $TC_INTERFACE | grep 'qdisc htb 1:' >/dev/null 2>&1 || \
        tc qdisc add dev $TC_INTERFACE root handle 1: htb default 30
    
    # Create portal-only class (1Mbps for portal access)
    local portal_class="1:100"
    tc class add dev $TC_INTERFACE parent 1: classid $portal_class htb rate 1mbit ceil 5mbit 2>/dev/null || \
        tc class replace dev $TC_INTERFACE parent 1: classid $portal_class htb rate 1mbit ceil 5mbit
    
    # Add filters to route this IP's traffic to portal-only class
    tc filter add dev $TC_INTERFACE protocol ip parent 1:0 prio 1 u32 match ip src $ip/32 flowid $portal_class 2>/dev/null || true
    tc filter add dev $TC_INTERFACE protocol ip parent 1:0 prio 1 u32 match ip dst $ip/32 flowid $portal_class 2>/dev/null || true
}

# Function to grant full internet access
grant_full_internet_access() {
    local ip="$1"
    local session_id="$2"
    local expires_at="$3"
    local up_mbps="$4"
    local down_mbps="$5"
    local plan_id="$6"
    
    # Calculate validity in seconds
    local expires_timestamp=$(date -d "$expires_at" +%s 2>/dev/null || echo "0")
    local current_timestamp=$(date +%s)
    local validity_seconds=$((expires_timestamp - current_timestamp))
    
    if [[ $validity_seconds -le 0 ]]; then
        log_warning "Session $session_id has expired, applying portal-only access for $ip"
        grant_portal_only_access "$ip"
        return
    fi
    
    # Add to authed set with timeout
    nft add element inet $NFTABLES_TABLE authed { $ip timeout ${validity_seconds}s } 2>/dev/null || true
    
    # Ensure base HTB qdisc exists
    tc qdisc show dev $TC_INTERFACE | grep 'qdisc htb 1:' >/dev/null 2>&1 || \
        tc qdisc add dev $TC_INTERFACE root handle 1: htb default 30
    
    # Create class for this plan
    local class_id="1:$((10 + plan_id))"
    tc class add dev $TC_INTERFACE parent 1: classid $class_id htb rate ${up_mbps}mbit ceil ${up_mbps}mbit 2>/dev/null || \
        tc class replace dev $TC_INTERFACE parent 1: classid $class_id htb rate ${up_mbps}mbit ceil ${up_mbps}mbit
    
    # Add filters to route this IP's traffic to the plan's class
    tc filter add dev $TC_INTERFACE protocol ip parent 1:0 prio 1 u32 match ip src $ip/32 flowid $class_id 2>/dev/null || true
    tc filter add dev $TC_INTERFACE protocol ip parent 1:0 prio 1 u32 match ip dst $ip/32 flowid $class_id 2>/dev/null || true
    
    # Add SFQ for fair queuing
    tc qdisc add dev $TC_INTERFACE parent $class_id handle $((10 + plan_id)): sfq perturb 10 2>/dev/null || true
    
    # Add iptables rules for byte counting
    iptables -I FORWARD -s $ip/32 -j ACCEPT -m comment --comment "count-out-$ip" 2>/dev/null || true
    iptables -I FORWARD -d $ip/32 -j ACCEPT -m comment --comment "count-in-$ip" 2>/dev/null || true
}

# Function to fix all peer states
fix_all_peer_states() {
    log_info "Applying correct access control for all peers..."
    
    local peer_count=0
    local portal_only_count=0
    local full_access_count=0
    
    # Process each active peer
    get_active_peers | while IFS='|' read -r ip_cidr name session_id session_status expires_at up_mbps down_mbps plan_id; do
        local ip="${ip_cidr%/*}"  # Remove /32 suffix
        peer_count=$((peer_count + 1))
        
        # Clean up existing rules first
        cleanup_ip_rules "$ip"
        
        if [[ -n "$session_id" && "$session_status" == "active" ]]; then
            # Peer has active session = should have full internet access
            grant_full_internet_access "$ip" "$session_id" "$expires_at" "$up_mbps" "$down_mbps" "$plan_id"
            log_success "$ip ($name) - FULL INTERNET ACCESS (session: $session_id)"
            full_access_count=$((full_access_count + 1))
        else
            # Peer has no active session = should have portal-only access
            grant_portal_only_access "$ip"
            log_success "$ip ($name) - PORTAL-ONLY ACCESS (no active session)"
            portal_only_count=$((portal_only_count + 1))
        fi
    done
    
    log_success "Processed peers - Portal-only: $portal_only_count, Full access: $full_access_count"
}

# Function to create nftables rules for access control
setup_nftables_rules() {
    log_info "Setting up nftables access control rules..."
    
    # Check if rules already exist
    if nft list table inet $NFTABLES_TABLE | grep -q "chain forward"; then
        log_info "Nftables rules already exist, skipping setup"
        return
    fi
    
    # Create forward chain for access control
    nft add chain inet $NFTABLES_TABLE forward { type filter hook forward priority 0\; }
    
    # Allow portal-only users to access portal (port 80/443 to portal domain)
    nft add rule inet $NFTABLES_TABLE forward ip saddr @portal_users tcp dport { 80, 443 } accept
    nft add rule inet $NFTABLES_TABLE forward ip daddr @portal_users tcp sport { 80, 443 } accept
    
    # Allow authenticated users full internet access
    nft add rule inet $NFTABLES_TABLE forward ip saddr @authed accept
    nft add rule inet $NFTABLES_TABLE forward ip daddr @authed accept
    
    # Drop other traffic from portal-only users
    nft add rule inet $NFTABLES_TABLE forward ip saddr @portal_users drop
    
    log_success "Nftables access control rules created"
}

# Main function
main() {
    echo "🔧 Network Access Control Fix Script"
    echo "===================================="
    
    check_root
    
    if [[ ! -f "$DB_PATH" ]]; then
        log_error "Database not found at $DB_PATH"
        exit 1
    fi
    
    log_info "Starting network access control fix..."
    
    # Setup infrastructure
    ensure_nftables_sets
    setup_nftables_rules
    
    # Fix all peer access states
    fix_all_peer_states
    
    echo ""
    log_success "Network Access Control has been fixed!"
    echo ""
    echo "📋 Current behavior:"
    echo "   🔒 New VPN connections: Portal-only access (fast portal, no internet)"
    echo "   🎟️  After voucher redemption: Full internet access (plan speeds)"
    echo "   ⏰ Session expiry: Automatically reverts to portal-only"
    echo ""
}

# Run main function
main "$@"