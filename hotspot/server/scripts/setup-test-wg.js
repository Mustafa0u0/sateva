#!/usr/bin/env node

const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');

const execAsync = promisify(exec);

async function setupTestWireGuard() {
  try {
    console.log('🔧 Setting up WireGuard for Testing');
    console.log('===================================');

    // Check if WireGuard tools are available
    try {
      await execAsync('which wg');
      console.log('✓ WireGuard tools found');
    } catch (error) {
      console.log('❌ WireGuard tools not found!');
      console.log('Install with:');
      console.log('  macOS: brew install wireguard-tools');
      console.log('  Ubuntu: sudo apt install wireguard-tools');
      return;
    }

    // Generate server keys
    console.log('\n1. Generating server keys...');
    const { stdout: serverPrivateKey } = await execAsync('wg genkey');
    const { stdout: serverPublicKey } = await execAsync(`echo "${serverPrivateKey.trim()}" | wg pubkey`);

    const serverPrivKey = serverPrivateKey.trim();
    const serverPubKey = serverPublicKey.trim();

    console.log('✓ Server keys generated');

    // Get local IP
    let localIP;
    try {
      const { stdout } = await execAsync("hostname -I | awk '{print $1}'");
      localIP = stdout.trim() || 'localhost';
    } catch (error) {
      localIP = 'localhost';
    }

    console.log(`✓ Local IP detected: ${localIP}`);

    // Update .env file
    console.log('\n2. Updating .env file...');
    const envPath = path.join(__dirname, '../../.env');
    const envContent = await fs.readFile(envPath, 'utf8');
    
    const updatedEnv = envContent
      .replace(/WG_SERVER_ENDPOINT=.*/, `WG_SERVER_ENDPOINT=${localIP}:51820`)
      .replace(/WG_SERVER_PUBKEY=.*/, `WG_SERVER_PUBKEY=${serverPubKey}`);
    
    await fs.writeFile(envPath, updatedEnv);
    console.log('✓ Environment file updated');

    // Create test directory
    const testDir = path.join(__dirname, '../../test-wireguard');
    await fs.mkdir(testDir, { recursive: true });

    // Create server config
    console.log('\n3. Creating server configuration...');
    const serverConfig = `[Interface]
PrivateKey = ${serverPrivKey}
Address = 10.100.0.1/24
ListenPort = 51820
SaveConfig = false

# Traffic control setup
PostUp = tc qdisc add dev wg0 root handle 1: htb default 30 || true
PostUp = tc class add dev wg0 parent 1: classid 1:1 htb rate 1000mbit || true
PostUp = tc class add dev wg0 parent 1:1 classid 1:30 htb rate 1mbit ceil 1000mbit || true

# Cleanup
PostDown = tc qdisc del dev wg0 root || true

# NAT for internet access (adjust interface as needed)
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT || true
PostUp = iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE || true
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT || true
PostDown = iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE || true`;

    await fs.writeFile(path.join(testDir, 'wg0.conf'), serverConfig);
    console.log('✓ Server config created');

    // Generate test client keys
    console.log('\n4. Generating test client configuration...');
    const { stdout: clientPrivateKey } = await execAsync('wg genkey');
    const { stdout: clientPublicKey } = await execAsync(`echo "${clientPrivateKey.trim()}" | wg pubkey`);

    const clientPrivKey = clientPrivateKey.trim();
    const clientPubKey = clientPublicKey.trim();

    // Create client config
    const clientConfig = `[Interface]
PrivateKey = ${clientPrivKey}
Address = 10.100.0.2/32
DNS = 8.8.8.8, 8.8.4.4

[Peer]
PublicKey = ${serverPubKey}
Endpoint = ${localIP}:51820
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 25`;

    await fs.writeFile(path.join(testDir, 'client.conf'), clientConfig);
    console.log('✓ Client config created');

    // Add client peer to server config
    const serverConfigWithPeer = serverConfig + `

# Test client peer
[Peer]
PublicKey = ${clientPubKey}
AllowedIPs = 10.100.0.2/32`;

    await fs.writeFile(path.join(testDir, 'wg0.conf'), serverConfigWithPeer);
    console.log('✓ Client peer added to server config');

    // Generate QR code if possible
    console.log('\n5. Generating QR code...');
    try {
      await execAsync(`qrencode -t PNG -o "${path.join(testDir, 'client-qr.png')}" < "${path.join(testDir, 'client.conf')}"`);
      console.log('✓ QR code generated');
    } catch (error) {
      console.log('⚠️  qrencode not found. Install it to generate QR codes:');
      console.log('  macOS: brew install qrencode');
      console.log('  Ubuntu: sudo apt install qrencode');
    }

    console.log('\n🎉 WireGuard Test Setup Complete!');
    console.log('=================================');
    
    console.log('\n📁 Files created:');
    console.log(`  • ${testDir}/wg0.conf    (Server config)`);
    console.log(`  • ${testDir}/client.conf (Client config)`);
    console.log(`  • ${testDir}/client-qr.png (QR code - if qrencode available)`);

    console.log('\n🔧 Environment updated:');
    console.log(`  • WG_SERVER_ENDPOINT: ${localIP}:51820`);
    console.log(`  • WG_SERVER_PUBKEY: ${serverPubKey}`);

    console.log('\n🚀 What this enables:');
    console.log('  ✅ Real WireGuard key generation in admin portal');
    console.log('  ✅ Proper client configurations');
    console.log('  ✅ QR codes that actually work');
    console.log('  ✅ Testing the complete user journey');

    console.log('\n📱 Testing instructions:');
    console.log('1. Restart your dev server: npm run dev');
    console.log('2. Go to admin portal → Users → "Get QR Code"');
    console.log('3. Import generated config to WireGuard app');
    console.log('4. Test the complete user flow');

    console.log('\n⚠️  Note: This is for development testing only!');
    console.log('For production, use the VPS installation script.');

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
  }
}

// Run if called directly
if (require.main === module) {
  setupTestWireGuard();
}

module.exports = { setupTestWireGuard };