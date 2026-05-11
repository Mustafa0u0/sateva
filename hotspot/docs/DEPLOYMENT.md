# VPN Hotspot Portal - Deployment Guide

## Quick Start (VPS Deployment)

### Prerequisites
- Ubuntu 20.04+ or Debian 11+ VPS
- Root access
- Public IP address
- Domain name (optional, for SSL)

### One-Line Installation

```bash
curl -sSL https://raw.githubusercontent.com/your-repo/vpn-hotspot-portal/main/scripts/vps-install.sh | sudo bash
```

Or clone and run:

```bash
git clone https://github.com/your-repo/vpn-hotspot-portal.git
cd vpn-hotspot-portal
sudo bash scripts/vps-install.sh
```

### Manual Installation Steps

1. **Prepare the VPS**:
```bash
# Update system
apt update && apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# Install dependencies
apt install -y git nginx wireguard wireguard-tools nftables
```

2. **Clone and Setup**:
```bash
# Clone repository
git clone https://github.com/your-repo/vpn-hotspot-portal.git /opt/vpn-portal
cd /opt/vpn-portal

# Install dependencies and build
npm run deploy:prep

# Setup database
npm run setup:complete
```

3. **Configure Environment**:
```bash
# Copy example environment
cp .env.example /etc/vpn-portal/.env

# Edit configuration
nano /etc/vpn-portal/.env
```

4. **Run Installation Script**:
```bash
sudo bash scripts/vps-install.sh
```

## Development Setup

### Local Development

```bash
# Clone repository
git clone https://github.com/your-repo/vpn-hotspot-portal.git
cd vpn-hotspot-portal

# Install all dependencies
npm run install:all

# Setup database
npm run setup:complete

# Start development servers
npm run dev
```

Access the portal at:
- User Portal: http://localhost:3000
- Admin Portal: http://localhost:3000/admin
- API: http://localhost:3001/api

### Available Scripts

```bash
# Development
npm run dev              # Start both client and server in dev mode
npm run server:dev       # Start only server with nodemon
npm run client:dev       # Start only client React app

# Production
npm run build           # Build client for production
npm run build:prod      # Build with production optimizations
npm run start           # Start production server

# Database
npm run migrate         # Run database migrations
npm run setup:plans     # Create default plans
npm run setup:complete  # Run migrations + create plans

# Deployment
npm run deploy:prep     # Install deps + build for production
npm run deploy:vps      # Run VPS installation script

# Monitoring
npm run test:connection # Test database connection
npm run logs           # View service logs (production)
npm run status         # Check service status (production)
npm run backup         # Create backup (production)
```

## Production Configuration

### Environment Variables

Edit `/etc/vpn-portal/.env`:

```bash
# Server Configuration
NODE_ENV=production
PORT=3001

# Database
DB_PATH=/var/lib/vpn-portal/portal.db

# WireGuard Configuration  
WG_INTERFACE=wg0
WG_SERVER_IP=10.100.0.1
WG_SERVER_PORT=51820
WG_SERVER_ENDPOINT=your-server.com:51820
WG_SERVER_PUBKEY=your_server_public_key
WG_SUBNET=10.100.0.0/24
WG_DNS=8.8.8.8,8.8.4.4

# Network Configuration
PORTAL_DOMAIN=your-portal.com
NFTABLES_TABLE=portal
TC_INTERFACE=wg0

# Security
JWT_SECRET=your_generated_secret

# Admin defaults (CHANGE THESE!)
ADMIN_EMAIL=admin@portal.local
ADMIN_PASSWORD=admin123
```

### SSL Certificate Setup

#### Option 1: Let's Encrypt (Recommended)

```bash
# Install certbot
apt install -y certbot python3-certbot-nginx

# Get certificate
certbot --nginx -d your-portal.com

# Auto-renewal
crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

#### Option 2: Custom Certificate

```bash
# Place your certificates
cp your-cert.pem /etc/ssl/certs/portal.crt
cp your-key.pem /etc/ssl/private/portal.key

# Update Nginx configuration
nano /etc/nginx/sites-available/vpn-portal
```

### Firewall Configuration

```bash
# Open required ports
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
ufw allow 51820/udp # WireGuard

# Enable firewall
ufw --force enable
```

## Management Commands

### Service Management

```bash
# Control services
vpn-portal start|stop|restart|status|logs

# Individual services
systemctl start|stop|restart vpn-portal
systemctl start|stop|restart nginx  
systemctl start|stop|restart wg-quick@wg0
```

### Network Management

```bash
# nftables (firewall/walled garden)
portal-nft add-ip 10.100.0.5 3600    # Authorize IP for 1 hour
portal-nft remove-ip 10.100.0.5      # Remove authorization
portal-nft list-ips                  # Show authorized IPs
portal-nft status                     # Show all rules

# Traffic control (bandwidth limiting)
portal-tc add-user 10.100.0.5 10     # Limit to 10 Mbps
portal-tc remove-user 10.100.0.5     # Remove limits
portal-tc list-users                 # Show active limits
portal-tc stats                       # Show statistics
```

### Database Management

```bash
# Backup database
sqlite3 /var/lib/vpn-portal/portal.db ".backup /tmp/portal-backup.db"

# View tables
sqlite3 /var/lib/vpn-portal/portal.db ".tables"

# Check active sessions
sqlite3 /var/lib/vpn-portal/portal.db "SELECT * FROM sessions WHERE status='active';"
```

## Monitoring and Logs

### View Logs

```bash
# Portal application logs
journalctl -u vpn-portal -f

# Nginx logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log

# WireGuard status
wg show

# System logs
dmesg | tail
```

### Monitoring Scripts

Create monitoring script `/usr/local/bin/portal-monitor`:

```bash
#!/bin/bash

echo "=== VPN Portal Status ==="
vpn-portal status

echo -e "\n=== Active Sessions ==="
sqlite3 /var/lib/vpn-portal/portal.db "SELECT COUNT(*) as active_sessions FROM sessions WHERE status='active';"

echo -e "\n=== WireGuard Peers ==="
wg show wg0 | grep -c "peer:"

echo -e "\n=== Disk Usage ==="
df -h /var/lib/vpn-portal

echo -e "\n=== Memory Usage ==="
free -h

echo -e "\n=== Last 5 Log Entries ==="
journalctl -u vpn-portal -n 5 --no-pager
```

### Performance Monitoring

```bash
# Monitor bandwidth usage
portal-tc stats

# Check nftables performance
nft list table inet portal -a

# Monitor system resources
htop
iotop
```

## Troubleshooting

### Common Issues

**Service won't start:**
```bash
# Check logs
journalctl -u vpn-portal -n 50

# Check configuration
vpn-portal status

# Test database connection
npm run test:connection
```

**WireGuard connection fails:**
```bash
# Check WireGuard status
wg show

# Check port binding
netstat -ulnp | grep 51820

# Check firewall
portal-nft status
```

**Users can't access internet:**
```bash
# Check if IP is authorized
portal-nft list-ips

# Check traffic control
portal-tc list-users

# Check routing
ip route show
```

### Log Analysis

```bash
# Find errors in logs
journalctl -u vpn-portal | grep -i error

# Monitor session activities
tail -f /var/log/vpn-portal/audit.log

# Check failed login attempts
journalctl -u vpn-portal | grep "login failed"
```

## Security Hardening

### System Security

```bash
# Update system regularly
apt update && apt upgrade -y

# Disable root login
echo "PermitRootLogin no" >> /etc/ssh/sshd_config
systemctl restart ssh

# Setup fail2ban
apt install -y fail2ban
systemctl enable fail2ban
```

### Application Security

1. **Change Default Credentials**: Update admin password immediately
2. **Use Strong JWT Secret**: Generate with `openssl rand -base64 32`
3. **Enable Rate Limiting**: Already configured in the application
4. **Regular Backups**: Setup automated backups
5. **Monitor Logs**: Check for suspicious activities

### Network Security

```bash
# Check open ports
nmap -sS localhost

# Monitor connections
netstat -tuln

# Check iptables rules
iptables -L -n -v
```

## Backup and Recovery

### Automated Backup Script

Create `/usr/local/bin/portal-backup`:

```bash
#!/bin/bash

BACKUP_DIR="/var/backups/vpn-portal"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/portal_backup_$DATE.tar.gz"

mkdir -p $BACKUP_DIR

# Create backup
tar -czf $BACKUP_FILE \
  /var/lib/vpn-portal \
  /etc/vpn-portal \
  /etc/wireguard \
  /etc/nginx/sites-available/vpn-portal

# Keep only last 7 backups
find $BACKUP_DIR -name "portal_backup_*.tar.gz" -mtime +7 -delete

echo "Backup created: $BACKUP_FILE"
```

### Restore from Backup

```bash
# Stop services
vpn-portal stop

# Restore data
tar -xzf /var/backups/vpn-portal/portal_backup_DATE.tar.gz -C /

# Start services
vpn-portal start
```

## Scaling and Optimization

### Performance Tuning

```bash
# Optimize database
sqlite3 /var/lib/vpn-portal/portal.db "VACUUM; ANALYZE;"

# Tune kernel parameters
echo "net.core.rmem_max = 134217728" >> /etc/sysctl.conf
echo "net.core.wmem_max = 134217728" >> /etc/sysctl.conf
sysctl -p
```

### Load Balancing (Advanced)

For high-traffic deployments, consider:
- Multiple VPS instances behind a load balancer
- Shared database (PostgreSQL instead of SQLite)
- Redis for session management
- CDN for static assets

## Support

For issues and questions:
1. Check logs: `vpn-portal logs`
2. Review this documentation
3. Check GitHub issues
4. Create support ticket with logs and configuration details