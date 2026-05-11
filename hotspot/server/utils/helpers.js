const crypto = require('crypto');
const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const QRCode = require('qrcode');

const execAsync = promisify(exec);

const generateVoucherCode = () => {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
};

const generateVoucherQR = async (voucherCode) => {
  try {
    const qrDir = path.join(__dirname, '../../data/voucher-qr');
    await fs.mkdir(qrDir, { recursive: true });
    
    const qrFileName = `voucher_${voucherCode}_${Date.now()}.png`;
    const qrPath = path.join(qrDir, qrFileName);
    
    // Create portal URL with voucher code pre-filled
    const portalUrl = `http://10.200.0.1:3001/?voucher=${voucherCode}`;
    
    // Generate QR code with portal URL instead of just voucher code
    await QRCode.toFile(qrPath, portalUrl, {
      width: 256,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'M'
    });
    
    // Verify the file was created
    try {
      await fs.access(qrPath);
      console.log(`QR code generated successfully: ${qrPath} -> ${portalUrl}`);
    } catch (error) {
      throw new Error(`Failed to verify QR code file creation: ${qrPath}`);
    }
    
    return qrPath;
  } catch (error) {
    console.error('Error generating voucher QR code:', error);
    throw new Error('Failed to generate voucher QR code');
  }
};

const generateWireGuardKeys = async () => {
  try {
    const { stdout: privkey } = await execAsync('wg genkey');
    const { stdout: pubkey } = await execAsync(`echo "${privkey.trim()}" | wg pubkey`);
    
    return {
      privkey: privkey.trim(),
      pubkey: pubkey.trim()
    };
  } catch (error) {
    console.error('Error generating WireGuard keys:', error);
    throw new Error('Failed to generate WireGuard keys');
  }
};

const getNextAvailableIP = async () => {
  const database = require('../models/database');
  
  // Get ALL IP addresses from wg_peers table regardless of status to prevent duplicates
  const usedIPs = await database.all('SELECT ip_cidr FROM wg_peers');
  const usedIPSet = new Set(usedIPs.map(row => row.ip_cidr.split('/')[0]));
  
  const baseIP = process.env.WG_SERVER_IP || '10.100.0.1';
  const subnet = baseIP.split('.').slice(0, 3).join('.');
  
  for (let i = 2; i <= 254; i++) {
    const ip = `${subnet}.${i}`;
    if (!usedIPSet.has(ip)) {
      return `${ip}/32`;
    }
  }
  
  throw new Error('No available IP addresses in subnet');
};

const generateWireGuardConfig = async (user) => {
  try {
    // Check required environment variables
    const serverPubkey = process.env.WG_SERVER_PUBKEY;
    const serverEndpoint = process.env.WG_SERVER_ENDPOINT;
    const dns = process.env.WG_DNS || '8.8.8.8,8.8.4.4';
    
    if (!serverPubkey) {
      throw new Error('WG_SERVER_PUBKEY environment variable not set');
    }
    
    if (!serverEndpoint) {
      throw new Error('WG_SERVER_ENDPOINT environment variable not set');
    }
    
    // Development mode warning
    if (process.env.NODE_ENV === 'development' && 
        (serverPubkey.includes('PLACEHOLDER') || serverEndpoint.includes('localhost'))) {
      console.warn('⚠️  Using development WireGuard configuration - not suitable for production');
    }
    
    const keys = await generateWireGuardKeys();
    const ipCIDR = await getNextAvailableIP();
    
    const configContent = `[Interface]
PrivateKey = ${keys.privkey}
Address = ${ipCIDR}
DNS = ${dns}

[Peer]
PublicKey = ${serverPubkey}
Endpoint = ${serverEndpoint}
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 25`;

    const configDir = path.join(__dirname, '../../data/configs');
    const qrDir = path.join(__dirname, '../../data/qr');
    
    await fs.mkdir(configDir, { recursive: true });
    await fs.mkdir(qrDir, { recursive: true });
    
    const configFileName = `${user.id}_${Date.now()}.conf`;
    const qrFileName = `${user.id}_${Date.now()}.png`;
    
    const configPath = path.join(configDir, configFileName);
    const qrPath = path.join(qrDir, qrFileName);
    
    await fs.writeFile(configPath, configContent);
    await QRCode.toFile(qrPath, configContent);
    
    // Only try to add peer in production where WireGuard interface exists
    if (process.env.NODE_ENV === 'production') {
      try {
        await execAsync(`wg set wg0 peer ${keys.pubkey} allowed-ips ${ipCIDR}`);
        console.log(`Added WireGuard peer: ${keys.pubkey} -> ${ipCIDR}`);
        
        // CRITICAL: Grant portal-only access immediately when peer connects
        await grantPortalOnlyAccess(ipCIDR.split('/')[0]);
        console.log(`✅ Granted portal-only access to ${ipCIDR} - user can now access voucher portal`);
      } catch (error) {
        console.warn('Warning: Could not add peer to WireGuard interface:', error.message);
      }
    } else {
      console.log(`🧪 Development: Would add WireGuard peer ${keys.pubkey} -> ${ipCIDR}`);
      console.log(`🧪 Development: Would grant portal-only access to ${ipCIDR}`);
    }
    
    return {
      pubkey: keys.pubkey,
      privkey: keys.privkey,
      ip_cidr: ipCIDR,
      conf_path: configPath,
      qr_path: qrPath,
      config_content: configContent
    };
  } catch (error) {
    console.error('Error generating WireGuard config:', error);
    throw new Error('Failed to generate WireGuard configuration');
  }
};

const removeWireGuardPeer = async (pubkey) => {
  if (process.env.NODE_ENV === 'production') {
    try {
      await execAsync(`wg set wg0 peer ${pubkey} remove`);
      console.log(`Removed WireGuard peer: ${pubkey}`);
    } catch (error) {
      console.warn('Warning: Could not remove peer from WireGuard interface:', error.message);
    }
  } else {
    console.log(`🧪 Development: Would remove WireGuard peer ${pubkey}`);
  }
};

const grantPortalOnlyAccess = async (ip) => {
  try {
    const tableName = process.env.NFTABLES_TABLE || 'portal';
    
    // Add to portal_users set (allows access to portal but not full internet)
    await execAsync(`nft add element inet ${tableName} portal_users { ${ip} }`);
    console.log(`Added ${ip} to portal-only access (can reach voucher portal)`);
    
    // Apply basic traffic control (throttled speed for portal access)
    await execAsync(`tc qdisc add dev wg0 root handle 1: htb default 30`);
    await execAsync(`tc class add dev wg0 parent 1: classid 1:1 htb rate 100mbit`);
    await execAsync(`tc class add dev wg0 parent 1:1 classid 1:10 htb rate 1mbit ceil 5mbit`); // Portal-only: 1Mbps
    await execAsync(`tc filter add dev wg0 protocol ip parent 1:0 prio 1 u32 match ip src ${ip} flowid 1:10`);
    
    console.log(`Applied portal-only traffic control for ${ip} (1Mbps)`);
  } catch (error) {
    console.warn('Warning: Could not grant portal-only access:', error.message);
  }
};

const addToNftablesSet = async (ip, ttlSeconds = 86400) => {
  try {
    const tableName = process.env.NFTABLES_TABLE || 'portal';
    await execAsync(`nft add element inet ${tableName} authed { ${ip} timeout ${ttlSeconds}s }`);
    console.log(`Added ${ip} to nftables authed set with TTL ${ttlSeconds}s`);
  } catch (error) {
    console.warn('Warning: Could not add IP to nftables set:', error.message);
  }
};

const removeFromNftablesSet = async (ip) => {
  try {
    const tableName = process.env.NFTABLES_TABLE || 'portal';
    await execAsync(`nft delete element inet ${tableName} authed { ${ip} }`);
    console.log(`Removed ${ip} from nftables authed set`);
  } catch (error) {
    console.warn('Warning: Could not remove IP from nftables set:', error.message);
  }
};

const addTrafficControl = async (ip, planId, upMbps, downMbps) => {
  try {
    const interface = process.env.TC_INTERFACE || 'wg0';
    const classId = `1:${10 + planId}`;
    
    // Ensure HTB qdisc exists (this is already set up by our restoration script)
    // Just add the specific class and filter for this user
    
    // Add HTB class for this user's plan with accounting
    await execAsync(`tc class add dev ${interface} parent 1:10 classid ${classId} htb rate ${upMbps}mbit ceil ${upMbps}mbit`);
    
    // Add filter to classify packets from this IP for accounting and QoS
    await execAsync(`tc filter add dev ${interface} protocol ip parent 1: prio 1 u32 match ip src ${ip}/32 flowid ${classId}`);
    await execAsync(`tc filter add dev ${interface} protocol ip parent 1: prio 1 u32 match ip dst ${ip}/32 flowid ${classId}`);
    
    // Add SFQ for fair queuing
    await execAsync(`tc qdisc add dev ${interface} parent ${classId} handle ${10 + planId}: sfq perturb 10`);
    
    // Add iptables rules for precise byte counting (both directions)
    await execAsync(`iptables -I FORWARD -s ${ip}/32 -j ACCEPT -m comment --comment "count-out-${ip}"`);
    await execAsync(`iptables -I FORWARD -d ${ip}/32 -j ACCEPT -m comment --comment "count-in-${ip}"`);
    
    // Also add to INPUT chain for better accounting
    await execAsync(`iptables -I INPUT -s ${ip}/32 -j ACCEPT -m comment --comment "count-input-${ip}"`);
    await execAsync(`iptables -I OUTPUT -d ${ip}/32 -j ACCEPT -m comment --comment "count-output-${ip}"`);
    
    console.log(`Added traffic control for ${ip}: ${upMbps}/${downMbps} Mbps (class ${classId}) with accounting`);
  } catch (error) {
    console.warn('Warning: Could not add traffic control:', error.message);
  }
};

const removeTrafficControl = async (ip, planId) => {
  try {
    const interface = process.env.TC_INTERFACE || 'wg0';
    const classId = `1:${10 + planId}`;
    const queueId = `${10 + planId}:`;
    
    // Remove iptables counting rules first (all variants)
    try {
      await execAsync(`iptables -D FORWARD -s ${ip}/32 -j ACCEPT -m comment --comment "count-out-${ip}"`);
      await execAsync(`iptables -D FORWARD -d ${ip}/32 -j ACCEPT -m comment --comment "count-in-${ip}"`);
      await execAsync(`iptables -D INPUT -s ${ip}/32 -j ACCEPT -m comment --comment "count-input-${ip}"`);
      await execAsync(`iptables -D OUTPUT -d ${ip}/32 -j ACCEPT -m comment --comment "count-output-${ip}"`);
      
      // Also try to remove old format rules
      await execAsync(`iptables -D FORWARD -s ${ip}/32 -j ACCEPT -m comment --comment "count-${ip}"`);
      await execAsync(`iptables -D FORWARD -d ${ip}/32 -j ACCEPT -m comment --comment "count-${ip}"`);
    } catch (error) {
      // Rules might not exist
    }
    
    // Remove TC filters
    try {
      await execAsync(`tc filter del dev ${interface} protocol ip parent 1: prio 1 u32 match ip src ${ip}/32`);
      await execAsync(`tc filter del dev ${interface} protocol ip parent 1: prio 1 u32 match ip dst ${ip}/32`);
    } catch (error) {
      // Filters might not exist
    }
    
    // Remove child qdisc
    try {
      await execAsync(`tc qdisc del dev ${interface} parent ${classId} handle ${queueId}`);
    } catch (error) {
      // Child qdisc might not exist
    }
    
    // Remove class
    try {
      await execAsync(`tc class del dev ${interface} classid ${classId}`);
    } catch (error) {
      // Class might not exist
    }
    
    console.log(`Removed traffic control for ${ip} (class ${classId}) with accounting`);
  } catch (error) {
    console.warn('Warning: Could not remove traffic control:', error.message);
  }
};

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatDuration = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${remainingSeconds}s`;
  }
};

// Function to revert user to portal-only access (used by sessionManager)
const revertToPortalOnlyAccess = async (ip) => {
  try {
    const tableName = process.env.NFTABLES_TABLE || 'portal';
    const tcInterface = process.env.TC_INTERFACE || 'wg0';
    
    // Remove from authed set
    await execAsync(`nft delete element inet ${tableName} authed { ${ip} } 2>/dev/null || true`);
    
    // Add to portal_users set
    await execAsync(`nft add element inet ${tableName} portal_users { ${ip} }`);
    
    // Remove any existing traffic control
    await removeTrafficControl(ip, 1); // Use plan ID 1 as fallback
    
    // Apply portal-only traffic control (1Mbps for portal access)
    const portalClassId = '1:100';
    
    // Ensure base HTB qdisc exists
    try {
      await execAsync(`tc qdisc show dev ${tcInterface} | grep 'qdisc htb 1:' || tc qdisc add dev ${tcInterface} root handle 1: htb default 30`);
    } catch (error) {
      // Might already exist
    }
    
    // Create portal-only class
    try {
      await execAsync(`tc class add dev ${tcInterface} parent 1: classid ${portalClassId} htb rate 1mbit ceil 5mbit`);
    } catch (error) {
      // Class might already exist, replace it
      try {
        await execAsync(`tc class replace dev ${tcInterface} parent 1: classid ${portalClassId} htb rate 1mbit ceil 5mbit`);
      } catch (replaceError) {
        console.warn(`Could not create/replace portal class for ${ip}:`, replaceError.message);
      }
    }
    
    // Add filters
    await execAsync(`tc filter add dev ${tcInterface} protocol ip parent 1:0 prio 1 u32 match ip src ${ip}/32 flowid ${portalClassId}`);
    await execAsync(`tc filter add dev ${tcInterface} protocol ip parent 1:0 prio 1 u32 match ip dst ${ip}/32 flowid ${portalClassId}`);
    
    console.log(`Reverted ${ip} to portal-only access (1Mbps)`);
  } catch (error) {
    console.warn('Warning: Could not revert to portal-only access:', error.message);
  }
};

module.exports = {
  generateVoucherCode,
  generateVoucherQR,
  generateWireGuardKeys,
  getNextAvailableIP,
  generateWireGuardConfig,
  removeWireGuardPeer,
  grantPortalOnlyAccess,
  revertToPortalOnlyAccess,
  addToNftablesSet,
  removeFromNftablesSet,
  addTrafficControl,
  removeTrafficControl,
  formatBytes,
  formatDuration
};