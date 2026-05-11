# MikroTik Configuration for VPN Hotspot Portal

This guide covers the complete MikroTik setup for your VPN hotspot portal architecture with **simplified on-site networking**.

## Overview

**Your Architecture:**
- **VPS**: Handles WireGuard server, portal, walled garden, traffic shaping, and internet NAT
- **MikroTik 2116**: Main router providing normal internet routing and DHCP for your site
- **hAP ax3**: Simple Wi-Fi access point in bridge mode for "SATEVA" SSID

**Key Point**: MikroTik handles NO hotspot logic, NO vouchers, NO traffic shaping. It's just a normal router + AP setup that allows clients to reach the VPS.

## Equipment Setup

### MikroTik 2116 (Main Router)
- **Role**: Site router with normal DHCP/NAT
- **WAN**: Your ISP connection
- **LAN**: Internal network (192.168.1.0/24 suggested)
- **Function**: Route traffic, allow outbound to VPS

### hAP ax3 (Access Point)
- **Role**: Wi-Fi bridge/AP only
- **Mode**: Bridge mode (no routing)
- **SSID**: "SATEVA" with WPA2/WPA3
- **Function**: Provide Wi-Fi for users to connect to VPS

## Configuration Steps

### Part A: MikroTik 2116 (Main Router) Setup

#### 1. Basic Router Configuration

```bash
# Reset to defaults if needed
/system reset-configuration no-defaults=yes skip-backup=yes

# Set identity
/system identity set name="SATEVA-Router"

# Basic IP configuration
/ip address add address=192.168.1.1/24 interface=bridge network=192.168.1.0

# DHCP Server for local network
/ip pool add name=local-pool ranges=192.168.1.100-192.168.1.200
/ip dhcp-server network add address=192.168.1.0/24 gateway=192.168.1.1 dns-server=8.8.8.8,8.8.4.4
/ip dhcp-server add name=local-dhcp interface=bridge address-pool=local-pool disabled=no

# NAT for internet access
/ip firewall nat add chain=srcnat out-interface=ether1 action=masquerade comment="Default masquerade"

# DNS
/ip dns set servers=8.8.8.8,8.8.4.4 allow-remote-requests=yes
```

#### 2. Firewall Rules (Essential for VPS Access)

```bash
# INPUT chain - protect the router
/ip firewall filter add chain=input connection-state=established,related action=accept comment="Allow established"
/ip firewall filter add chain=input connection-state=invalid action=drop comment="Drop invalid"
/ip firewall filter add chain=input interface=bridge src-address=192.168.1.0/24 action=accept comment="Allow local LAN"
/ip firewall filter add chain=input protocol=icmp action=accept comment="Allow ICMP"
/ip firewall filter add chain=input action=drop comment="Drop all other input"

# FORWARD chain - allow VPS access
# Replace YOUR_VPS_IP with actual VPS IP address
/ip firewall filter add chain=forward src-address=192.168.1.0/24 dst-address=YOUR_VPS_IP protocol=udp dst-port=51820 action=accept comment="Allow WireGuard to VPS"
/ip firewall filter add chain=forward src-address=192.168.1.0/24 dst-address=YOUR_VPS_IP protocol=tcp dst-port=80,443 action=accept comment="Allow HTTP/HTTPS to VPS"
/ip firewall filter add chain=forward connection-state=established,related action=accept comment="Allow established"
/ip firewall filter add chain=forward action=accept comment="Allow all forward (or customize as needed)"
```

#### 3. Quality of Service (Optional but Recommended)

```bash
# Prioritize traffic to your VPS portal for snappy login experience
/queue type add name=portal-priority kind=pfifo pfifo-limit=50
/queue simple add name=portal-traffic target=YOUR_VPS_IP/32 max-limit=100M/100M priority=1/1 comment="Prioritize portal traffic"
```

#### 4. Port Forwarding (if needed for remote access)

```bash
# Optional: SSH access to router
/ip firewall nat add chain=dstnat dst-port=2222 protocol=tcp action=dst-nat to-addresses=192.168.1.1 to-ports=22 comment="SSH access"
/ip firewall filter add chain=input protocol=tcp dst-port=22 src-address=YOUR_MANAGEMENT_IP action=accept place-before=0 comment="Allow SSH from management"
```

### Part B: hAP ax3 (Access Point) Configuration

#### 1. Reset and Basic Setup

```bash
# Reset to defaults
/system reset-configuration no-defaults=yes skip-backup=yes

# Set identity
/system identity set name="SATEVA-AP"

# Configure as bridge/AP mode
/interface bridge add name=bridge-ap

# Add all interfaces to bridge (except WAN if you have one)
/interface bridge port add bridge=bridge-ap interface=ether1
/interface bridge port add bridge=bridge-ap interface=ether2
/interface bridge port add bridge=bridge-ap interface=ether3
/interface bridge port add bridge=bridge-ap interface=ether4
/interface bridge port add bridge=bridge-ap interface=wlan1
```

#### 2. Wi-Fi Configuration

```bash
# Configure 2.4GHz Wi-Fi
/interface wireless security-profiles add name=sateva-security mode=wpa2 authentication-types=wpa2-psk wpa2-pre-shared-key="YOUR_WIFI_PASSWORD"

/interface wireless set wlan1 disabled=no mode=ap-bridge ssid="SATEVA" security-profile=sateva-security country=no_country_set frequency=auto channel-width=20/40mhz-XX distance=indoors

# Configure 5GHz Wi-Fi (if available)
/interface wireless set wlan2 disabled=no mode=ap-bridge ssid="SATEVA_5G" security-profile=sateva-security country=no_country_set frequency=auto channel-width=20/40/80mhz-XXXX distance=indoors
```

#### 3. IP Configuration (Bridge Mode)

```bash
# Get IP from main router via DHCP
/ip dhcp-client add interface=bridge-ap disabled=no add-default-route=yes use-peer-dns=yes use-peer-ntp=yes comment="DHCP client for bridge"

# Alternative: Static IP if you prefer
# /ip address add address=192.168.1.10/24 interface=bridge-ap
# /ip route add dst-address=0.0.0.0/0 gateway=192.168.1.1
```

#### 4. Management and Security

```bash
# Disable unnecessary services
/ip service disable telnet,ftp,www,api,api-ssl

# Keep SSH for management
/ip service set ssh port=22 disabled=no

# Set admin password
/user set admin password="YOUR_ADMIN_PASSWORD"

# Optional: Create management user
/user add name=tech password="TECH_PASSWORD" group=full comment="Technical support"
```

## Network Diagram

```
Internet
   │
   │ (ISP Connection)
   │
┌──▼──────────────┐    Ethernet    ┌─────────────────┐
│ MikroTik 2116   ├───────────────►│ hAP ax3         │
│ (Main Router)   │                │ (Bridge/AP)     │
│ 192.168.1.1/24  │                │ 192.168.1.x     │
└─────────────────┘                └─────────────────┘
        │                                   │
        │ (Local Network)                   │ Wi-Fi: "SATEVA"
        │                                   │
┌───────▼────────┐                ┌────────▼─────────┐
│ Local Devices  │                │ Wi-Fi Clients    │
│ Wired/Wi-Fi    │                │ Get DHCP from    │
│                │                │ MikroTik 2116    │
└────────────────┘                └──────────────────┘
                                           │
                                           │ WireGuard + Portal
                                           │
                                    ┌──────▼──────┐
                                    │ VPS Portal  │
                                    │ (Your VPS)  │
                                    └─────────────┘
```

## Verification Steps

### On MikroTik 2116:

```bash
# Check interfaces
/interface print

# Check IP addresses
/ip address print

# Check DHCP leases
/ip dhcp-server lease print

# Check routes
/ip route print

# Test connectivity to VPS
/tool ping YOUR_VPS_IP count=4

# Check firewall rules
/ip firewall filter print
```

### On hAP ax3:

```bash
# Check bridge status
/interface bridge print

# Check wireless status
/interface wireless print status

# Check connected clients
/interface wireless registration-table print

# Check IP configuration
/ip address print
/ip route print
```

## User Journey Testing

1. **Connect to Wi-Fi**: Client connects to "SATEVA" SSID
2. **Get IP**: Client gets IP from MikroTik 2116 DHCP (192.168.1.x)
3. **Install WireGuard**: Client scans QR code from admin portal
4. **Connect VPN**: Client activates WireGuard connection to VPS
5. **Access Portal**: Client opens browser, gets redirected to portal (walled garden)
6. **Redeem Voucher**: Client enters voucher code
7. **Get Internet**: VPS authorizes client IP, applies speed limit, opens internet access

## Troubleshooting

### Client Cannot Reach VPS

```bash
# On MikroTik 2116, check if VPS traffic is allowed
/ip firewall filter print where comment~"VPS"

# Test VPS connectivity from router
/tool ping YOUR_VPS_IP

# Check if UDP 51820 is open
/tool traceroute YOUR_VPS_IP protocol=udp port=51820
```

### Wi-Fi Issues on hAP ax3

```bash
# Check wireless interface status
/interface wireless print status

# Check security profile
/interface wireless security-profiles print

# Check connected clients
/interface wireless registration-table print

# Monitor wireless
/interface wireless monitor wlan1 duration=10
```

### DHCP Issues

```bash
# Check DHCP server status on 2116
/ip dhcp-server print

# Check DHCP leases
/ip dhcp-server lease print

# Check DHCP network configuration
/ip dhcp-server network print
```

## Security Recommendations

1. **Change Default Passwords**: Update all default passwords
2. **Disable Unused Services**: Keep only SSH for management
3. **Restrict Management Access**: Limit SSH access to known IPs
4. **Update Firmware**: Keep RouterOS updated
5. **Monitor Logs**: Check system logs regularly
6. **Backup Configuration**: Regular configuration backups

```bash
# Create configuration backup
/system backup save name=sateva-backup

# Export configuration
/export file=sateva-config
```

## Advanced Configuration

### VLAN Separation (Optional)

If you want to separate guest Wi-Fi from local network:

```bash
# On MikroTik 2116: Create VLAN for guests
/interface vlan add name=guest-vlan vlan-id=100 interface=bridge
/ip address add address=192.168.100.1/24 interface=guest-vlan

# Separate DHCP for guests
/ip pool add name=guest-pool ranges=192.168.100.100-192.168.100.200
/ip dhcp-server network add address=192.168.100.0/24 gateway=192.168.100.1 dns-server=8.8.8.8
/ip dhcp-server add name=guest-dhcp interface=guest-vlan address-pool=guest-pool

# Firewall rules to isolate guest network
/ip firewall filter add chain=forward src-address=192.168.100.0/24 dst-address=192.168.1.0/24 action=drop comment="Block guest to local"
```

### Bandwidth Management (Optional)

```bash
# Limit bandwidth for local users (separate from VPS limits)
/queue simple add name=local-limit target=192.168.1.0/24 max-limit=50M/50M comment="Local network limit"

# Per-user limits example
/queue simple add name=user-limit target=192.168.1.100/32 max-limit=10M/10M comment="Specific user limit"
```

## Summary

This MikroTik setup provides:

✅ **Simple Architecture**: No complex hotspot configuration on MikroTik  
✅ **Clean Separation**: VPS handles all portal logic, MikroTik just routes  
✅ **Easy Management**: Standard router setup, familiar to most network admins  
✅ **Reliable Access**: Direct path for clients to reach VPS portal  
✅ **Scalable**: Can handle many concurrent users without MikroTik bottlenecks  

The key is keeping MikroTik simple - it's just providing network access so clients can reach your VPS where all the magic happens!