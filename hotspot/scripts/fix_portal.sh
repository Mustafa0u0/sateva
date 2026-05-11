#!/bin/bash

# Portal Application Fix Script
# Resolves module loading, traffic control, and nftables issues

set -e

echo "🔧 Portal Application Fix Script"
echo "================================"

# Function to log with timestamp
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# 1. Fix Node.js module loading issues
fix_node_modules() {
    log "Fixing Node.js module loading issues..."
    
    # Stop portal application if running
    if command_exists pm2; then
        pm2 stop portal-a 2>/dev/null || true
        log "Stopped portal application"
    fi
    
    # Rebuild native modules
    if [ -f "package.json" ]; then
        log "Rebuilding native modules..."
        npm rebuild 2>/dev/null || {
            log "npm rebuild failed, trying alternative approach..."
            rm -rf node_modules
            npm install
        }
    fi
    
    # Clear Node.js cache
    if [ -d "node_modules/.cache" ]; then
        rm -rf node_modules/.cache
        log "Cleared Node.js cache"
    fi
}

# 2. Fix traffic control (tc) configuration
fix_traffic_control() {
    log "Fixing traffic control configuration..."
    
    # Remove existing qdisc configurations
    tc qdisc del dev wg0 root 2>/dev/null || true
    log "Removed existing traffic control rules"
    
    # Wait a moment for cleanup
    sleep 1
    
    # Add new qdisc without conflicts
    tc qdisc add dev wg0 root handle 1: htb default 30 2>/dev/null || {
        log "Warning: Could not add traffic control rule (interface may not exist)"
    }
}

# 3. Fix nftables configuration
fix_nftables() {
    log "Fixing nftables configuration..."
    
    # Create portal table and chain if they don't exist
    nft add table inet portal 2>/dev/null || true
    nft add set inet portal portal_users { type ipv4_addr \; } 2>/dev/null || true
    
    # Add the IP address to the set
    nft add element inet portal portal_users { 10.200.0.41 } 2>/dev/null || {
        log "Warning: Could not add IP to nftables set"
    }
    
    log "nftables configuration updated"
}

# 4. Restart services
restart_services() {
    log "Restarting services..."
    
    # Restart portal application
    if command_exists pm2; then
        pm2 restart portal-a 2>/dev/null || {
            log "Could not restart with pm2, trying direct start..."
            pm2 start portal-a 2>/dev/null || true
        }
    fi
}

# Main execution
main() {
    log "Starting portal application fixes..."
    
    # Check if running as root for network operations
    if [[ $EUID -ne 0 ]]; then
        log "Warning: Running without root privileges. Some network fixes may fail."
        log "Consider running: sudo $0"
    fi
    
    # Execute fixes
    fix_node_modules
    
    if [[ $EUID -eq 0 ]]; then
        fix_traffic_control
        fix_nftables
    else
        log "Skipping network configuration (requires root)"
    fi
    
    restart_services
    
    log "✅ Portal application fixes completed!"
    log "Check the application logs to verify it's running correctly."
}

# Handle script arguments
case "${1:-}" in
    "node")
        fix_node_modules
        ;;
    "network")
        if [[ $EUID -eq 0 ]]; then
            fix_traffic_control
            fix_nftables
        else
            log "Error: Network fixes require root privileges"
            exit 1
        fi
        ;;
    "restart")
        restart_services
        ;;
    *)
        main
        ;;
esac