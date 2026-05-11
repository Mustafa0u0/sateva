#!/bin/bash

# VPN Portal Installation Script
# This script installs and configures the VPN portal system

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
INSTALL_DIR="/opt/vpn-portal"
SERVICE_USER="vpn-portal"
NODE_VERSION="18"

echo -e "${BLUE}=== VPN Portal Installation Script ===${NC}"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}Error: This script must be run as root${NC}"
    exit 1
fi

# Update system
echo -e "${YELLOW}Updating system packages...${NC}"
apt-get update && apt-get upgrade -y

# Install required packages
echo -e "${YELLOW}Installing required packages...${NC}"
apt-get install -y \
    curl \
    wget \
    git \
    nodejs \
    npm \
    sqlite3 \
    wireguard \
    wireguard-tools \
    nftables \
    iproute2 \
    iptables \
    nginx \
    certbot \
    python3-certbot-nginx

# Install Node.js LTS
echo -e "${YELLOW}Installing Node.js ${NODE_VERSION}...${NC}"
curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
apt-get install -y nodejs

# Create service user
echo -e "${YELLOW}Creating service user...${NC}"
if ! id "$SERVICE_USER" &>/dev/null; then
    useradd --system --shell /bin/false --home /nonexistent $SERVICE_USER
fi

# Create installation directory
echo -e "${YELLOW}Setting up installation directory...${NC}"
mkdir -p $INSTALL_DIR
chown $SERVICE_USER:$SERVICE_USER $INSTALL_DIR

# Copy application files
echo -e "${YELLOW}Copying application files...${NC}"
if [ -d "/tmp/vpn-portal" ]; then
    cp -r /tmp/vpn-portal/* $INSTALL_DIR/
else
    echo -e "${RED}Error: Source files not found in /tmp/vpn-portal${NC}"
    echo "Please copy the project files to /tmp/vpn-portal before running this script"
    exit 1
fi

# Set proper ownership
chown -R $SERVICE_USER:$SERVICE_USER $INSTALL_DIR

# Install Node.js dependencies
echo -e "${YELLOW}Installing Node.js dependencies...${NC}"
cd $INSTALL_DIR
sudo -u $SERVICE_USER npm install

# Build React client
echo -e "${YELLOW}Building React client...${NC}"
cd $INSTALL_DIR/client
sudo -u $SERVICE_USER npm install
sudo -u $SERVICE_USER npm run build

# Create directories
echo -e "${YELLOW}Creating required directories...${NC}"
mkdir -p /var/log/vpn-portal
mkdir -p /etc/vpn-portal
mkdir -p $INSTALL_DIR/data/{configs,qr}
chown -R $SERVICE_USER:$SERVICE_USER /var/log/vpn-portal
chown -R $SERVICE_USER:$SERVICE_USER $INSTALL_DIR/data

# Create environment file
echo -e "${YELLOW}Creating environment configuration...${NC}"
if [ ! -f /etc/vpn-portal/.env ]; then
    cp $INSTALL_DIR/.env.example /etc/vpn-portal/.env
    
    # Generate JWT secret
    JWT_SECRET=$(openssl rand -base64 32)
    sed -i "s/your-super-secret-jwt-key-change-this-in-production/$JWT_SECRET/" /etc/vpn-portal/.env
    
    echo -e "${GREEN}Environment file created at /etc/vpn-portal/.env${NC}"
    echo -e "${YELLOW}Please edit this file to configure your settings${NC}"
fi

# Create systemd service
echo -e "${YELLOW}Creating systemd service...${NC}"
cat > /etc/systemd/system/vpn-portal.service << EOF
[Unit]
Description=VPN Portal Service
After=network.target
Wants=network.target

[Service]
Type=simple
User=$SERVICE_USER
Group=$SERVICE_USER
WorkingDirectory=$INSTALL_DIR
EnvironmentFile=/etc/vpn-portal/.env
ExecStart=/usr/bin/node server/index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

# Security settings
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=$INSTALL_DIR/data /var/log/vpn-portal

[Install]
WantedBy=multi-user.target
EOF

# Enable and start service
systemctl daemon-reload
systemctl enable vpn-portal.service

# Setup database
echo -e "${YELLOW}Setting up database...${NC}"
cd $INSTALL_DIR
sudo -u $SERVICE_USER NODE_ENV=production npm run migrate

# Configure WireGuard
echo -e "${YELLOW}Configuring WireGuard...${NC}"
if [ ! -f /etc/wireguard/wg0.conf ]; then
    # Generate server keys
    SERVER_PRIVATE_KEY=$(wg genkey)
    SERVER_PUBLIC_KEY=$(echo "$SERVER_PRIVATE_KEY" | wg pubkey)
    
    cat > /etc/wireguard/wg0.conf << EOF
[Interface]
PrivateKey = $SERVER_PRIVATE_KEY
Address = 10.200.0.1/24
ListenPort = 51820
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE
SaveConfig = true

# Peers will be added automatically by the portal
EOF

    chmod 600 /etc/wireguard/wg0.conf
    
    # Update environment with server public key
    sed -i "s/YOUR_SERVER_PUBLIC_KEY/$SERVER_PUBLIC_KEY/" /etc/vpn-portal/.env
    
    echo -e "${GREEN}WireGuard configured with public key: $SERVER_PUBLIC_KEY${NC}"
fi

# Enable WireGuard interface
systemctl enable wg-quick@wg0.service

# Setup nftables
echo -e "${YELLOW}Setting up nftables...${NC}"
$INSTALL_DIR/scripts/setup-nftables.sh

# Setup traffic control
echo -e "${YELLOW}Setting up traffic control...${NC}"
$INSTALL_DIR/scripts/setup-tc.sh

# Configure Nginx
echo -e "${YELLOW}Configuring Nginx...${NC}"
cat > /etc/nginx/sites-available/vpn-portal << EOF
server {
    listen 80;
    server_name _;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";

    # Serve static files
    location / {
        root $INSTALL_DIR/client/build;
        try_files \$uri \$uri/ /index.html;
    }

    # API proxy
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

# Enable Nginx site
ln -sf /etc/nginx/sites-available/vpn-portal /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# Enable IP forwarding
echo -e "${YELLOW}Enabling IP forwarding...${NC}"
echo 'net.ipv4.ip_forward = 1' >> /etc/sysctl.conf
echo 'net.ipv6.conf.all.forwarding = 1' >> /etc/sysctl.conf
sysctl -p

# Create management scripts
echo -e "${YELLOW}Creating management scripts...${NC}"
cat > /usr/local/bin/vpn-portal << 'EOF'
#!/bin/bash

INSTALL_DIR="/opt/vpn-portal"
SERVICE_NAME="vpn-portal"

case "$1" in
    start)
        systemctl start $SERVICE_NAME
        echo "VPN Portal started"
        ;;
    stop)
        systemctl stop $SERVICE_NAME
        echo "VPN Portal stopped"
        ;;
    restart)
        systemctl restart $SERVICE_NAME
        echo "VPN Portal restarted"
        ;;
    status)
        systemctl status $SERVICE_NAME
        ;;
    logs)
        journalctl -u $SERVICE_NAME -f
        ;;
    update)
        echo "Stopping service..."
        systemctl stop $SERVICE_NAME
        
        echo "Updating code..."
        cd $INSTALL_DIR
        git pull
        
        echo "Installing dependencies..."
        sudo -u vpn-portal npm install
        
        echo "Building client..."
        cd client
        sudo -u vpn-portal npm install
        sudo -u vpn-portal npm run build
        
        echo "Starting service..."
        systemctl start $SERVICE_NAME
        echo "Update complete"
        ;;
    backup)
        backup_dir="/opt/backups/vpn-portal-$(date +%Y%m%d-%H%M%S)"
        mkdir -p "$backup_dir"
        
        echo "Backing up database..."
        cp $INSTALL_DIR/data/portal.db "$backup_dir/"
        
        echo "Backing up configuration..."
        cp -r /etc/vpn-portal "$backup_dir/"
        cp /etc/wireguard/wg0.conf "$backup_dir/"
        
        echo "Backup created at $backup_dir"
        ;;
    *)
        echo "Usage: $0 {start|stop|restart|status|logs|update|backup}"
        exit 1
        ;;
esac
EOF

chmod +x /usr/local/bin/vpn-portal

# Final setup
echo -e "${YELLOW}Performing final setup...${NC}"

# Start WireGuard
systemctl start wg-quick@wg0.service

# Start VPN Portal
systemctl start vpn-portal.service

# Show status
echo ""
echo -e "${GREEN}=== Installation Complete! ===${NC}"
echo ""
echo -e "${BLUE}Service Status:${NC}"
systemctl --no-pager status vpn-portal.service
echo ""
echo -e "${BLUE}Management Commands:${NC}"
echo "  vpn-portal start|stop|restart|status|logs|update|backup"
echo "  portal-nft add-ip|remove-ip|list-ips|status"
echo "  portal-tc add-user|remove-user|list-users|stats"
echo ""
echo -e "${BLUE}Access URLs:${NC}"
echo "  User Portal: http://$(hostname -I | awk '{print $1}')"
echo "  Admin Portal: http://$(hostname -I | awk '{print $1}')/admin"
echo ""
echo -e "${BLUE}Default Admin Credentials:${NC}"
echo "  Email: admin@portal.local"
echo "  Password: admin123"
echo ""
echo -e "${YELLOW}Important:${NC}"
echo "1. Edit /etc/vpn-portal/.env to configure your settings"
echo "2. Configure your domain and SSL certificates"
echo "3. Change the default admin password"
echo "4. Update WireGuard endpoint in environment file"
echo ""
echo -e "${GREEN}Installation completed successfully!${NC}"