#!/usr/bin/env node

/**
 * Test MDM Google AMAPI Connection
 * This verifies that your MDM credentials are working correctly
 */

const { google } = require('googleapis');
const fs = require('fs');

// Your configuration
const config = {
  projectId: 'sateva-mdm-prod',
  keyPath: '/Volumes/SSD/Projects/projects/hostpot/secrets/sateva-mdm-service-account.json',
  enterpriseId: 'LC03u7zc00'
};

async function testConnection() {
  console.log('🔧 Testing MDM Connection...\n');
  console.log('Project ID:', config.projectId);
  console.log('Enterprise ID:', config.enterpriseId);
  console.log('Key Path:', config.keyPath);
  console.log('\n' + '='.repeat(50) + '\n');

  try {
    // Check if key file exists
    if (!fs.existsSync(config.keyPath)) {
      throw new Error('Service account key file not found!');
    }

    // Initialize Google Auth
    const auth = new google.auth.GoogleAuth({
      keyFile: config.keyPath,
      scopes: ['https://www.googleapis.com/auth/androidmanagement']
    });

    const authClient = await auth.getClient();
    const androidmanagement = google.androidmanagement({
      version: 'v1',
      auth: authClient
    });

    const enterpriseName = `enterprises/${config.enterpriseId}`;

    // Test 1: Get enterprise info
    console.log('📱 Test 1: Getting enterprise info...');
    try {
      const enterprise = await androidmanagement.enterprises.get({
        name: enterpriseName
      });
      console.log('✅ Enterprise found:', enterprise.data.name);
      console.log('   Display name:', enterprise.data.enterpriseDisplayName || 'Not set');
      console.log('   Created:', enterprise.data.createdTime || 'Unknown');
    } catch (error) {
      console.error('❌ Failed to get enterprise:', error.message);
      throw error;
    }

    // Test 2: List existing devices
    console.log('\n📱 Test 2: Listing devices...');
    try {
      const devices = await androidmanagement.enterprises.devices.list({
        parent: enterpriseName
      });
      
      if (devices.data.devices && devices.data.devices.length > 0) {
        console.log(`✅ Found ${devices.data.devices.length} device(s):`);
        devices.data.devices.forEach(device => {
          console.log(`   - ${device.name} (${device.state})`);
        });
      } else {
        console.log('✅ No devices enrolled yet (this is normal for new setup)');
      }
    } catch (error) {
      console.error('❌ Failed to list devices:', error.message);
    }

    // Test 3: List policies
    console.log('\n📱 Test 3: Listing policies...');
    try {
      const policies = await androidmanagement.enterprises.policies.list({
        parent: enterpriseName
      });
      
      if (policies.data.policies && policies.data.policies.length > 0) {
        console.log(`✅ Found ${policies.data.policies.length} policy/policies`);
      } else {
        console.log('✅ No policies defined yet (this is normal)');
      }
    } catch (error) {
      console.error('❌ Failed to list policies:', error.message);
    }

    // Test 4: Create test enrollment token
    console.log('\n📱 Test 4: Creating test enrollment token...');
    try {
      const enrollment = await androidmanagement.enterprises.enrollmentTokens.create({
        parent: enterpriseName,
        requestBody: {
          policyName: `${enterpriseName}/policies/test_policy`,
          oneTimeOnly: true,
          additionalData: 'test_device_001'
        }
      });
      
      console.log('✅ Enrollment token created successfully!');
      console.log('   Token:', enrollment.data.value?.substring(0, 20) + '...');
      console.log('   QR Code available:', !!enrollment.data.qrCode);
      console.log('   Expires:', enrollment.data.expirationTimestamp);
    } catch (error) {
      // This might fail if no policy exists, which is OK
      console.log('⚠️  Could not create enrollment token (need to create policy first)');
    }

    console.log('\n' + '='.repeat(50));
    console.log('🎉 MDM API CONNECTION SUCCESSFUL!');
    console.log('Your Google AMAPI credentials are working correctly.');
    console.log('\nNext steps:');
    console.log('1. Start your mobile-platform-backend server');
    console.log('2. Create a device in the MDM dashboard');
    console.log('3. Generate an enrollment QR code');
    console.log('4. Enroll an Android device');

  } catch (error) {
    console.error('\n❌ MDM CONNECTION FAILED!');
    console.error('Error:', error.message);
    
    if (error.code === 403) {
      console.error('\n⚠️  Permission denied. Make sure:');
      console.error('1. Android Management API is enabled in Google Cloud Console');
      console.error('2. Service account has the correct permissions');
      console.error('3. Enterprise ID is correct');
    } else if (error.code === 404) {
      console.error('\n⚠️  Enterprise not found. Check your enterprise ID.');
    }
    
    process.exit(1);
  }
}

// Check if googleapis is installed
try {
  require('googleapis');
  testConnection();
} catch (error) {
  console.log('📦 Installing required dependencies...');
  require('child_process').execSync('npm install googleapis', { stdio: 'inherit' });
  console.log('\nDependencies installed. Please run this script again.');
}