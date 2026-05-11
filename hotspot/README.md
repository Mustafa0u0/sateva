# VPN Hotspot Portal

A complete solution for managing VPN access with WireGuard, featuring user authentication, bandwidth limiting, and administrative controls. Perfect for creating a hotspot portal where users connect to Wi-Fi, get WireGuard configs, and redeem vouchers for internet access through your VPS.

## Features

### User Portal
- **Voucher-based Authentication**: Users redeem voucher codes to access VPN
- **Real-time Session Monitoring**: View connection status, data usage, and time remaining
- **Mobile-friendly Interface**: Responsive design for all devices
- **Session Management**: Connect/disconnect controls

### Admin Portal
- **Dashboard**: Overview of users, sessions, and system statistics
- **Plan Management**: Pre-configured plans (5M/10M/15M speeds) with time/data limits
- **User Management**: Create users and generate WireGuard configurations with QR codes
- **Voucher System**: Generate and manage access vouchers with QR codes
- **Session Monitoring**: View and manage active user sessions with real-time usage
- **Audit Logging**: Track all system activities with detailed logs

### Technical Features
- **WireGuard Integration**: Automatic peer management and configuration generation
- **Traffic Control**: Bandwidth limiting with `tc` (Traffic Control) and HTB classes
- **Walled Garden**: nftables-based access control before authentication
- **QR Code Generation**: Easy mobile configuration for WireGuard and vouchers
- **Session Enforcement**: Automatic disconnection on time/quota expiry
- **Quota Management**: Real-time bandwidth monitoring and quota enforcement
- **SQLite Database**: Lightweight, embedded database with automatic migrations
- **RESTful API**: Clean API design for all operations

## Architecture

This portal implements a **complete hotspot solution** with simple on-site networking:

```
                    ┌─────────────────┐
                    │   Internet      │
                    └─────────┬───────┘
                              │
                    ┌─────────▼───────┐
                    │    VPS Portal   │
                    │                 │
                    │ • WireGuard wg0 │
                    │ • Portal Web    │
                    │ • nftables      │    ◄─── All the magic happens here
                    │ • Traffic Ctrl  │
                    │ • NAT Gateway   │
                    └─────────▲───────┘
                              │ WireGuard + HTTPS
                              │
          ┌───────────────────┼───────────────────┐
          │     On-site Network (Simple)         │
          │                   │                  │
    ┌─────▼─────┐        ┌────▼────┐       ┌─────────┐
    │ MikroTik  │        │ hAP ax3 │       │ Users   │
    │ 2116      │◄──────►│ Bridge  │◄─────►│ Wi-Fi   │
    │ (Router)  │        │ Mode    │       │ SATEVA  │
    └───────────┘        └─────────┘       └─────────┘
    Normal DHCP/NAT       Just Wi-Fi AP      Get DHCP
    Allows VPS access     No hotspot logic   Scan QR codes
```

### Components

**VPS (Heavy Lifting):**
1. **WireGuard Server (`wg0`)**: Handles all VPN connections
2. **Portal (Node.js + React)**: User/Admin interfaces with authentication  
3. **nftables**: Implements walled garden (pre-login: portal only, post-login: full access)
4. **Traffic Control (tc)**: HTB classes for 5M/10M/15M bandwidth limiting
5. **NAT Gateway**: Routes client traffic to internet
6. **SQLite Database**: Stores users, sessions, vouchers, audit logs

**On-site (Simple):**
1. **MikroTik 2116**: Standard router with DHCP, allows outbound to VPS
2. **hAP ax3**: Bridge mode Wi-Fi AP broadcasting "SATEVA" SSID
3. **No complex logic**: Just provides network access to reach the VPS

## Installation

### Prerequisites

**VPS Requirements:**
- Ubuntu 20.04+ or Debian 11+ VPS with public IP
- Root access, 1GB+ RAM, 20GB+ storage
- Open ports: 22 (SSH), 80/443 (HTTP/HTTPS), 51820/UDP (WireGuard)

**On-site Requirements:**
- MikroTik 2116 (main router) + hAP ax3 (Wi-Fi AP)
- Internet connection allowing outbound UDP 51820 and HTTPS to VPS

### Quick VPS Installation

```bash
# One-line installation
curl -sSL https://raw.githubusercontent.com/your-repo/vpn-hotspot-portal/main/scripts/vps-install.sh | sudo bash

# Or clone and run
git clone https://github.com/your-repo/vpn-hotspot-portal.git
cd vpn-hotspot-portal  
sudo bash scripts/vps-install.sh
```

After installation:
1. **Change default admin credentials** (admin@portal.local / admin123)
2. **Configure SSL certificate** (Let's Encrypt recommended)
3. **Test the complete user journey**

### On-site MikroTik Setup

See **[docs/MIKROTIK_SETUP.md](docs/MIKROTIK_SETUP.md)** for complete configuration guide.

**Quick Summary:**
- **MikroTik 2116**: Standard router config, allow outbound to your VPS
- **hAP ax3**: Bridge mode, SSID "SATEVA", no hotspot logic needed

### Detailed Setup

For step-by-step installation and configuration:
- **VPS Setup**: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)  
- **MikroTik Config**: [docs/MIKROTIK_SETUP.md](docs/MIKROTIK_SETUP.md)

## Configuration

### Environment Variables

Key settings in `/etc/vpn-portal/.env`:

```bash
# Server Configuration
PORT=3001
WG_INTERFACE=wg0
WG_SERVER_IP=10.100.0.1
WG_SERVER_PORT=51820
WG_SERVER_ENDPOINT=your-server.com:51820

# Network Configuration
WG_SUBNET=10.100.0.0/24
PORTAL_DOMAIN=portal.local

# Security
JWT_SECRET=your-generated-secret

# Database
DB_PATH=./data/portal.db
```

### WireGuard Configuration

The installer automatically configures WireGuard, but you can customize `/etc/wireguard/wg0.conf`:

```ini
[Interface]
PrivateKey = <generated-private-key>
Address = 10.100.0.1/24
ListenPort = 51820
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE
SaveConfig = true
```

## User Journey

### Complete Workflow (SATEVA Hotspot)

**Step 1: User connects to Wi-Fi**
- User connects to "SATEVA" Wi-Fi (gets IP from MikroTik DHCP)
- No internet access yet, only local network access

**Step 2: Get WireGuard configuration**  
- Admin provides WireGuard QR code (generated from admin portal)
- User scans QR with WireGuard app, imports configuration

**Step 3: Connect VPN**
- User activates WireGuard connection → connects to VPS wg0
- User gets IP 10.100.0.x from VPS WireGuard subnet

**Step 4: Walled Garden (Portal Access)**
- User opens browser → **only portal accessible** (nftables walled garden)
- All other internet traffic blocked until authentication

**Step 5: Authenticate**
- User visits portal, enters voucher code (8-character code)
- Portal validates voucher and creates session

**Step 6: Internet Access Granted**
- VPS authorizes user IP in nftables set with TTL
- VPS applies bandwidth limits via traffic control (5M/10M/15M)
- User now has full internet access through VPS NAT

**Step 7: Session Management**
- Portal monitors usage and time limits in real-time
- Auto-disconnects when time expires or quota exceeded
- Admin can kick sessions or modify limits

### Admin Workflow

1. **Setup**: Access admin portal at `https://your-vps/admin`
2. **Plans**: Create/modify bandwidth and time-limited plans  
3. **Users**: Generate WireGuard configs with QR codes for distribution
4. **Vouchers**: Bulk generate voucher codes with QR codes for printing
5. **Monitor**: Real-time dashboard of active sessions and usage
6. **Manage**: Kick users, modify limits, view audit logs

## API Reference

### Authentication Endpoints

```bash
# Admin login
POST /api/auth/admin/login
{
  "email": "admin@portal.local",
  "password": "admin123"
}

# Redeem voucher (user)
POST /api/auth/redeem
{
  "code": "ABC12345"
}

# Get current session
GET /api/auth/me

# Disconnect session
POST /api/auth/disconnect
```

### Admin Endpoints

```bash
# Dashboard stats
GET /api/admin/dashboard

# Plans
GET /api/admin/plans
POST /api/admin/plans

# Users
GET /api/admin/users
POST /api/admin/users
POST /api/admin/users/:id/wireguard

# Vouchers
GET /api/admin/vouchers
POST /api/admin/vouchers

# Sessions
GET /api/admin/sessions
POST /api/admin/sessions/:id/kick

# Audit logs
GET /api/admin/audit-logs
```

## Management Commands

### Service Management

```bash
# Service control
vpn-portal start|stop|restart|status|logs

# View real-time logs
vpn-portal logs

# Update system
vpn-portal update

# Backup data
vpn-portal backup
```

### Network Management

```bash
# nftables (firewall)
portal-nft add-ip 10.100.0.5 3600    # Authorize IP for 1 hour
portal-nft remove-ip 10.100.0.5      # Remove authorization
portal-nft list-ips                  # Show authorized IPs
portal-nft status                     # Show all rules

# Traffic control (bandwidth)
portal-tc add-user 10.100.0.5 10     # Limit user to 10 Mbps
portal-tc remove-user 10.100.0.5     # Remove limits
portal-tc list-users                 # Show active limits
portal-tc stats                       # Show traffic statistics
```

### WireGuard Management

```bash
# Show interface status
wg show

# Add peer manually
wg set wg0 peer <public-key> allowed-ips 10.100.0.X/32

# Remove peer
wg set wg0 peer <public-key> remove

# Save configuration
wg-quick save wg0
```

## Security Considerations

### Network Security
- **Walled Garden**: Unauthenticated users can only access the portal
- **Firewall Rules**: nftables controls all traffic flow
- **IP Whitelisting**: Only authorized IPs can access internet
- **Automatic Cleanup**: Expired sessions are automatically terminated

### Application Security
- **JWT Authentication**: Secure token-based authentication
- **Rate Limiting**: Protection against brute force attacks
- **Input Validation**: All inputs are validated and sanitized
- **Audit Logging**: All actions are logged for compliance

### Best Practices
1. **Change Default Credentials**: Update admin password immediately
2. **Use HTTPS**: Configure SSL certificates with Let's Encrypt
3. **Regular Backups**: Use `vpn-portal backup` regularly
4. **Monitor Logs**: Check audit logs for suspicious activity
5. **Update System**: Keep the OS and packages updated

## Troubleshooting

### Common Issues

**Service won't start**:
```bash
# Check logs
journalctl -u vpn-portal.service -f

# Check configuration
sudo vpn-portal status
```

**WireGuard connection fails**:
```bash
# Check WireGuard status
wg show

# Verify firewall rules
portal-nft status

# Check if port is open
netstat -ulnp | grep 51820
```

**Users can't access internet**:
```bash
# Check if IP is authorized
portal-nft list-ips

# Verify traffic control
portal-tc list-users

# Check routing
ip route show table all
```

### Log Locations

- **Application Logs**: `journalctl -u vpn-portal.service`
- **Nginx Logs**: `/var/log/nginx/`
- **Database**: `/opt/vpn-portal/data/portal.db`
- **Audit Logs**: Via admin panel or API

## Development

### Local Development

```bash
# Install dependencies
npm run install:all

# Start development servers
npm run dev

# Build for production
npm run build
```

### Project Structure

```
├── server/                 # Node.js backend
│   ├── controllers/        # Route handlers
│   ├── middleware/         # Express middleware
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   ├── scripts/           # Database migrations
│   └── utils/             # Helper functions
├── client/                # React frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── hooks/         # Custom hooks
│   │   └── utils/         # Utilities
│   └── public/
├── scripts/               # Installation/setup scripts
└── config/               # Configuration files
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support and questions:
- Check the [troubleshooting section](#troubleshooting)
- Review logs using management commands
- Open an issue on GitHub

## Roadmap

- [ ] Multi-tenant support
- [ ] Payment integration (Stripe/PayPal)
- [ ] Email/SMS voucher delivery
- [ ] RADIUS authentication support
- [ ] Advanced analytics and reporting
- [ ] REST API documentation with Swagger
- [ ] Docker containerization
- [ ] Kubernetes deployment manifests