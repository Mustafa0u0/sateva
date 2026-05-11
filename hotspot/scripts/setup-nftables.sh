#!/bin/bash

# Setup nftables rules for VPN portal
# This script creates the walled garden and authorization system

set -e

NFTABLES_TABLE=${NFTABLES_TABLE:-portal}
WG_INTERFACE=${WG_INTERFACE:-wg0}
WG_SUBNET=${WG_SUBNET:-10.200.0.0/24}
PORTAL_IP=${PORTAL_IP:-$(hostname -I | awk '{print $1}')}
PORTAL_PORT=${PORTAL_PORT:-3001}

echo "Setting up nftables for VPN portal..."
echo "Table: $NFTABLES_TABLE"
echo "WG Interface: $WG_INTERFACE"
echo "WG Subnet: $WG_SUBNET"
echo "Portal: $PORTAL_IP:$PORTAL_PORT"

# Create nftables configuration
cat > /etc/nftables-portal.conf << EOF
#!/usr/sbin/nft -f

# VPN Portal nftables configuration
# Creates walled garden for unauthenticated users

table inet $NFTABLES_TABLE {
    # Set to store authorized IP addresses with TTL
    set authed {
        type ipv4_addr
        flags timeout
        timeout 24h
    }

    # Prerouting chain - first point of packet processing
    chain preroute {
        type filter hook prerouting priority filter; policy accept;
        
        # Allow loopback traffic
        iifname "lo" accept
        
        # Allow established and related connections
        ct state established,related accept
        
        # Rules for WireGuard interface
        iifname "$WG_INTERFACE" jump wg_rules
    }

    # WireGuard specific rules
    chain wg_rules {
        # Allow traffic from authorized IPs
        ip saddr @authed meta mark set 0x42 accept
        
        # Walled garden: only allow access to portal for unauthenticated users
        ip saddr $WG_SUBNET ip daddr $PORTAL_IP tcp dport $PORTAL_PORT accept
        ip saddr $WG_SUBNET ip daddr $PORTAL_IP tcp dport 80 accept
        ip saddr $WG_SUBNET ip daddr $PORTAL_IP tcp dport 443 accept
        
        # Allow DNS queries to portal server
        ip saddr $WG_SUBNET ip daddr $PORTAL_IP udp dport 53 accept
        
        # Drop all other traffic from unauthenticated users
        ip saddr $WG_SUBNET log prefix "portal-blocked: " drop
    }

    # Forward chain - for routing decisions
    chain forward {
        type filter hook forward priority filter; policy accept;
        
        # Allow marked traffic (authorized users)
        meta mark 0x42 accept
        
        # Block forwarding for unauthenticated WG users
        iifname "$WG_INTERFACE" ip saddr $WG_SUBNET drop
    }

    # Postrouting chain - for NAT
    chain postroute {
        type nat hook postrouting priority srcnat; policy accept;
        
        # NAT for authorized traffic going out WAN
        meta mark 0x42 masquerade
        
        # NAT for portal access
        ip saddr $WG_SUBNET ip daddr $PORTAL_IP masquerade
    }
}
EOF

# Load the nftables configuration
echo "Loading nftables configuration..."
nft -f /etc/nftables-portal.conf

# Create management script
cat > /usr/local/bin/portal-nft << 'EOF'
#!/bin/bash

NFTABLES_TABLE=${NFTABLES_TABLE:-portal}

case "$1" in
    add-ip)
        if [ -z "$2" ] || [ -z "$3" ]; then
            echo "Usage: $0 add-ip <ip> <timeout_seconds>"
            exit 1
        fi
        nft add element inet $NFTABLES_TABLE authed { $2 timeout $3s }
        echo "Added $2 to authorized set with timeout $3s"
        ;;
    remove-ip)
        if [ -z "$2" ]; then
            echo "Usage: $0 remove-ip <ip>"
            exit 1
        fi
        nft delete element inet $NFTABLES_TABLE authed { $2 }
        echo "Removed $2 from authorized set"
        ;;
    list-ips)
        nft list set inet $NFTABLES_TABLE authed
        ;;
    flush-ips)
        nft flush set inet $NFTABLES_TABLE authed
        echo "Flushed all authorized IPs"
        ;;
    status)
        nft list table inet $NFTABLES_TABLE
        ;;
    reload)
        nft -f /etc/nftables-portal.conf
        echo "Reloaded nftables configuration"
        ;;
    *)
        echo "Usage: $0 {add-ip|remove-ip|list-ips|flush-ips|status|reload}"
        echo ""
        echo "Examples:"
        echo "  $0 add-ip 10.200.0.5 3600    # Add IP for 1 hour"
        echo "  $0 remove-ip 10.200.0.5      # Remove IP immediately"
        echo "  $0 list-ips                  # Show authorized IPs"
        echo "  $0 status                    # Show all rules"
        exit 1
        ;;
esac
EOF

chmod +x /usr/local/bin/portal-nft

# Create systemd service to load rules on boot
cat > /etc/systemd/system/nftables-portal.service << EOF
[Unit]
Description=Load nftables rules for VPN Portal
After=network.target
Before=nftables.service

[Service]
Type=oneshot
ExecStart=/usr/sbin/nft -f /etc/nftables-portal.conf
ExecReload=/usr/sbin/nft -f /etc/nftables-portal.conf
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
EOF

# Enable the service
systemctl daemon-reload
systemctl enable nftables-portal.service

echo "nftables setup complete!"
echo ""
echo "Management commands:"
echo "  portal-nft add-ip 10.200.0.5 3600  # Authorize IP for 1 hour"
echo "  portal-nft remove-ip 10.200.0.5     # Remove IP authorization"
echo "  portal-nft list-ips                 # List authorized IPs"
echo "  portal-nft status                   # Show all rules"
echo ""
echo "Service status:"
systemctl status nftables-portal.service --no-pager -l