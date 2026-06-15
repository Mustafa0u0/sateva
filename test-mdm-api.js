const axios = require('axios');

// Test configuration
const API_BASE = 'http://localhost:3001/api';
const ADMIN_CREDS = {
  username: 'admin',
  password: 'admin123'
};

let authToken = null;

// Create axios instance
const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

// Color output for console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

function log(message, color = 'reset') {
  console.log(colors[color] + message + colors.reset);
}

async function testEndpoint(name, method, url, data = null) {
  try {
    log(`\nTesting: ${name}`, 'blue');
    const config = { method, url };
    if (data) config.data = data;
    
    const response = await api(config);
    log(`✓ ${name} - Status: ${response.status}`, 'green');
    
    if (response.data) {
      console.log('Response:', JSON.stringify(response.data, null, 2));
    }
    
    return response.data;
  } catch (error) {
    log(`✗ ${name} - Error: ${error.response?.status || error.message}`, 'red');
    if (error.response?.data) {
      console.log('Error details:', error.response.data);
    }
    return null;
  }
}

async function runTests() {
  log('\n========== MDM API Test Suite ==========\n', 'yellow');
  
  // 1. Login as admin
  log('1. Authenticating as admin...', 'yellow');
  try {
    const loginRes = await api.post('/auth/admin/login', ADMIN_CREDS);
    authToken = loginRes.data.token;
    log('✓ Authentication successful', 'green');
  } catch (error) {
    log('✗ Authentication failed', 'red');
    return;
  }
  
  // 2. Check MDM features
  await testEndpoint('Check MDM Features', 'GET', '/admin/features');
  
  // 3. Get MDM status
  await testEndpoint('Get MDM Status', 'GET', '/admin/mdm/status');
  
  // 4. List devices
  const devicesRes = await testEndpoint('List Devices', 'GET', '/admin/mdm/devices');
  
  // 5. Create a test device
  const testDevice = {
    name: 'Test Device',
    serial_number: 'TEST123456',
    imei: '123456789012345',
    model: 'Test Model',
    group: 'test'
  };
  const createRes = await testEndpoint('Create Device', 'POST', '/admin/mdm/devices', testDevice);
  
  let deviceId = null;
  if (createRes && createRes.device) {
    deviceId = createRes.device.id;
    log(`Created device with ID: ${deviceId}`, 'blue');
    
    // 6. Get device details
    await testEndpoint('Get Device Details', 'GET', `/admin/mdm/devices/${deviceId}`);
    
    // 7. Enroll device
    await testEndpoint('Enroll Device', 'POST', `/admin/mdm/devices/${deviceId}/enroll`);
    
    // 8. Get enrollment info
    await testEndpoint('Get Enrollment Info', 'GET', `/admin/mdm/devices/${deviceId}/enrollment`);
    
    // 9. Test commands
    log('\n--- Testing Device Commands ---', 'yellow');
    
    const commands = [
      { name: 'Lock Device', command: 'lock' },
      { name: 'Force Sync', command: 'sync' },
      { name: 'Disable Network', command: 'disable_network' },
      { name: 'Enable Network', command: 'enable_network' },
      { name: 'Reset Password', command: 'reset_password' }
    ];
    
    for (const cmd of commands) {
      await testEndpoint(
        `Send Command: ${cmd.name}`,
        'POST',
        `/admin/mdm/devices/${deviceId}/command`,
        { command: cmd.command }
      );
    }
    
    // 10. Test policies
    log('\n--- Testing Policy Endpoints ---', 'yellow');
    
    // WiFi Policy
    await testEndpoint('Create WiFi Policy', 'POST', '/admin/mdm/policies/wifi', {
      device_id: deviceId,
      config: {
        ssid: 'TestNetwork',
        password: 'TestPassword123',
        security: 'WPA2'
      }
    });
    
    // VPN Policy
    await testEndpoint('Create VPN Policy', 'POST', '/admin/mdm/policies/vpn', {
      device_id: deviceId,
      config: {
        server: 'vpn.example.com',
        protocol: 'OpenVPN',
        port: 1194
      }
    });
    
    // Hotspot Policy
    await testEndpoint('Create Hotspot Policy', 'POST', '/admin/mdm/policies/hotspot', {
      device_id: deviceId,
      config: {
        ssid: 'TestHotspot',
        password: 'HotspotPass123',
        max_clients: 5
      }
    });
    
    // Security Policy
    await testEndpoint('Create Security Policy', 'POST', '/admin/mdm/policies/security', {
      device_id: deviceId,
      config: {
        require_password: true,
        min_password_length: 8,
        screen_lock_timeout: 60
      }
    });
    
    // List policies
    await testEndpoint('List Device Policies', 'GET', `/admin/mdm/policies/${deviceId}`);
    
    // 11. Clean up - retire device
    await testEndpoint('Retire Device', 'DELETE', `/admin/mdm/devices/${deviceId}`);
  }
  
  log('\n========== Test Suite Complete ==========\n', 'yellow');
  
  // Summary
  log('Note: Some endpoints may fail if:', 'yellow');
  log('  - MDM_ENABLED is not set to "true"', 'yellow');
  log('  - Mobile platform backend is not running on port 3010', 'yellow');
  log('  - Database is not properly initialized', 'yellow');
}

// Run the tests
runTests().catch(error => {
  log(`\nFatal error: ${error.message}`, 'red');
  process.exit(1);
});