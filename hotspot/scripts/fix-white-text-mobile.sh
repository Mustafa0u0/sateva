#!/bin/bash

# Mobile White Text Fix Script
# Fixes white/invisible text on mobile by using explicit colors and solid backgrounds

set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    error "This script must be run as root"
    exit 1
fi

log "Starting mobile white text fix..."

# Define paths
PROJECT_DIR="/opt/hotspot"
LOGIN_FILE="/opt/hotspot/client/src/pages/user/Login.js"
BACKUP_DIR="/root/white-text-fix-backup-$(date +%Y%m%d_%H%M%S)"

# Create backup
log "Creating backup of current files..."
mkdir -p $BACKUP_DIR
cp $LOGIN_FILE $BACKUP_DIR/Login.js.backup 2>/dev/null || true

if [ ! -f "/opt/hotspot/client/src/pages/user/Login.js" ]; then
    error "Updated Login.js not found at /opt/hotspot/client/src/pages/user/Login.js"
    error "Please upload the fixed Login.js file to /opt/hotspot/client/src/pages/user/Login.js first"
    exit 1
fi
# Rebuild the client
log "Rebuilding React client with explicit styling..."

cd $PROJECT_DIR/client

# Check if we have the right tools
if ! command -v npm &> /dev/null; then
    error "npm not found. Please install Node.js and npm first."
    exit 1
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    log "Installing client dependencies..."
    npm install
fi

# Build the client
log "Building client..."
npm run build

if [ $? -eq 0 ]; then
    log "Client built successfully"
else
    error "Client build failed"
    exit 1
fi

# Restart the portal service
log "Restarting portal service..."

if pm2 list | grep -q portal-api; then
    pm2 restart portal-api
    log "PM2 portal-api restarted"
else
    warn "portal-api not found in PM2, trying other restart methods..."
    
    if systemctl is-active --quiet vpn-portal; then
        systemctl restart vpn-portal
        log "systemd vpn-portal restarted"
    else
        warn "No active portal service found to restart"
    fi
fi

# Wait a moment for service to start
sleep 3

# Test the portal endpoint
log "Testing portal endpoint..."
if curl -s -f http://localhost:3001/api/health > /dev/null; then
    log "✓ Portal API is responding"
else
    warn "Portal API health check failed"
fi

log "Mobile white text fix completed!"
log ""
log "What was fixed:"
log "- Input field: Added solid gray background with explicit white text color"
log "- Input field: Added inline style color: #ffffff to force white text"
log "- Scan QR button: Solid blue background with light blue text (#dbeafe)"
log "- Upload QR button: Solid purple background with light purple text (#e9d5ff)"
log "- Main button: Explicit white text with inline styles"
log "- All buttons: Added explicit inline style colors to override CSS issues"
log "- Replaced transparency effects with solid colors for mobile compatibility"
log ""
log "Backup created in: $BACKUP_DIR"
log ""
log "The portal should now display with:"
log "- White text visible in input field"
log "- Colored buttons with clearly visible text"
log "- Solid backgrounds instead of transparent ones"
log "- Explicit color styles that work on all mobile browsers"
log ""
log "Colors used:"
log "- Input field: Gray background with white text"
log "- Scan QR: Blue background (#3b82f6) with light blue text"
log "- Upload QR: Purple background (#9333ea) with light purple text"
log "- Main button: Blue-purple gradient with white text"
log ""
log "If text is still not visible:"
log "1. Clear browser cache completely"
log "2. Force refresh with Ctrl+F5 (or Cmd+Shift+R on mobile Safari)"
log "3. Try opening in incognito/private mode"
log "4. Check if the device has dark mode enabled affecting colors"