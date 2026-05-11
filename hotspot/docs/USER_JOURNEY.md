# User Journey - Complete Workflow

## Overview

This document explains the complete user journey for your VPN hotspot portal, from Wi-Fi connection to internet access.

## User Journey Steps

### Step 1: User Connects to Wi-Fi 📶
- **User Action**: Connects to "SATEVA" Wi-Fi network
- **Authentication**: Normal WPA2/WPA3 password (set on hAP ax3)
- **Network**: Gets IP from MikroTik 2116 DHCP (e.g., 192.168.1.x)
- **Internet Access**: None yet - only local network access

### Step 2: Admin Provides WireGuard QR Code 📱
- **Admin Action**: 
  1. Goes to Admin Portal → Users
  2. Creates a new user account
  3. Clicks "Get QR Code" button
  4. Downloads the QR code image
  5. Provides QR code to user (print, email, display, etc.)

### Step 3: User Scans QR Code & Connects VPN 🔗
- **User Action**: 
  1. Downloads WireGuard app on phone/device
  2. Scans the QR code provided by admin
  3. Imports WireGuard configuration
  4. Activates the VPN connection
- **Technical**: Device connects to VPS WireGuard server (wg0)
- **IP Assignment**: Gets VPS IP (10.100.0.x) from WireGuard subnet

### Step 4: Walled Garden - Portal Only Access 🚧
- **User Experience**: 
  1. Opens web browser
  2. Tries to visit any website (Google, Facebook, etc.)
  3. Gets redirected to portal login page
- **Technical**: nftables on VPS blocks all internet traffic except portal access
- **Available**: Only the portal website is reachable

### Step 5: User Enters Voucher Code 🎫
- **User Action**:
  1. Sees portal login page
  2. Enters 8-character voucher code (provided by admin)
  3. Clicks "Redeem" or "Connect"
- **Portal Action**:
  1. Validates voucher code
  2. Checks associated plan (5M/10M/15M, time limit, data quota)
  3. Creates user session
  4. Authorizes user IP in nftables with TTL
  5. Applies bandwidth limits via traffic control

### Step 6: Full Internet Access Granted 🌐
- **User Experience**:
  1. Portal shows "Connected" status
  2. Can now browse any website
  3. All traffic goes through VPS (public IP = VPS IP)
  4. Speed limited according to plan (5M/10M/15M)
- **Technical**:
  1. nftables allows full internet access for user IP
  2. Traffic control enforces bandwidth limits
  3. Session manager tracks usage and time

### Step 7: Session Management & Auto-Expiry ⏰
- **Automatic Monitoring**:
  1. Portal tracks data usage and time remaining
  2. User can see status on portal dashboard
  3. Admin can monitor all sessions in real-time
- **Auto-Disconnection**:
  1. When time expires OR data quota reached
  2. VPS removes IP from authorized set
  3. Removes traffic control rules
  4. User loses internet access (walled garden again)
- **Manual Control**: Admin can kick users anytime

## Admin Workflow

### Creating Users & QR Codes
1. **Access Admin Portal**: `https://your-vps/admin`
2. **Login**: Use admin credentials
3. **Navigate**: Go to "Users" section
4. **Create User**: Click "Add User" → Enter name/email → Create
5. **Generate QR**: Click "Get QR Code" next to user
6. **Download**: Save QR code image and WireGuard config
7. **Distribute**: Provide QR code to user (print, share, display)

### Creating Vouchers
1. **Navigate**: Go to "Vouchers" section  
2. **Select Plan**: Choose speed/time plan (5M/10M/15M)
3. **Generate**: Create batch of voucher codes
4. **Print/Share**: Distribute voucher codes to users

### Monitoring
1. **Dashboard**: Real-time overview of active sessions
2. **Sessions**: View all active users, usage, time remaining
3. **Kick Users**: Manually disconnect users if needed
4. **Audit Logs**: Track all activities and logins

## Technical Architecture

```
User Device (Wi-Fi) → MikroTik (DHCP) → VPS (WireGuard + Portal + Internet)
     ↓                    ↓                           ↓
192.168.1.x          Wi-Fi Bridge              10.100.0.x
Local access         Normal Router             Walled Garden
                                              ↓ (after voucher)
                                              Full Internet
```

### Network Components
- **MikroTik 2116**: Standard router (DHCP, allows VPS access)
- **hAP ax3**: Wi-Fi bridge mode (SSID: "SATEVA")
- **VPS**: All logic (WireGuard, portal, firewall, traffic control, NAT)

### VPS Services
- **WireGuard (wg0)**: VPN server for user connections
- **Portal**: Web interface for voucher redemption
- **nftables**: Walled garden implementation
- **Traffic Control**: Bandwidth limiting (5M/10M/15M)
- **Session Manager**: Automatic expiry and cleanup

## User Device Requirements

### WireGuard App
- **Android**: WireGuard from Google Play Store
- **iOS**: WireGuard from App Store  
- **Windows**: WireGuard for Windows
- **macOS**: WireGuard for macOS
- **Linux**: wireguard-tools package

### Supported Devices
- Smartphones (Android/iOS)
- Tablets
- Laptops (Windows/Mac/Linux)
- Any device with WireGuard client support

## Troubleshooting Common Issues

### User Can't Connect to Wi-Fi
- Check Wi-Fi password on hAP ax3
- Verify hAP ax3 is in bridge mode
- Check MikroTik 2116 DHCP settings

### QR Code Won't Scan
- Ensure QR code image is clear and properly sized
- Try different WireGuard app versions
- Manually enter config file instead

### VPN Connects But No Portal Access
- Check VPS WireGuard service: `wg show`
- Verify nftables rules: `portal-nft status`
- Check VPS firewall allows HTTP/HTTPS

### Portal Access But No Internet After Voucher
- Check if IP is authorized: `portal-nft list-ips`
- Verify traffic control: `portal-tc list-users`
- Check session status in admin portal

### Session Expires Too Quickly
- Check plan validity settings
- Verify system time on VPS
- Check session manager logs

## Security Considerations

### Network Security
- Only portal accessible before authentication
- All traffic routed through VPS
- Automatic session cleanup on expiry
- IP-based authorization with TTL

### Admin Security
- Change default admin credentials
- Use HTTPS for portal access
- Regular backup of user/session data
- Monitor audit logs for suspicious activity

### User Privacy
- No logging of user traffic content
- Session data cleanup after expiry
- Minimal personal data collection
- Clear data retention policies

## Scaling Considerations

### High User Count
- Monitor VPS resources (CPU/RAM/bandwidth)
- Consider multiple VPS instances with load balancer
- Database optimization for large user bases
- Traffic control tuning for performance

### Geographic Distribution
- Multiple VPS locations for better latency
- Regional admin portals
- Synchronized user/voucher databases
- CDN for static portal assets

This user journey ensures a smooth experience from Wi-Fi connection to full internet access while maintaining security and administrative control.