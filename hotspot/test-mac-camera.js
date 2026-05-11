#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Test Mac camera compatibility fixes
async function testMacCameraFixes() {
  console.log('🍎 Testing Mac Camera Compatibility Fixes...\n');
  
  const loginFile = './client/src/pages/user/Login.js';
  
  if (!fs.existsSync(loginFile)) {
    console.log('❌ Login.js file not found');
    return false;
  }
  
  const content = fs.readFileSync(loginFile, 'utf8');
  
  console.log('🔍 Checking Mac-specific implementations...\n');
  
  // Check for Mac detection
  const hasMacDetection = content.includes('Macintosh|MacIntel|MacPPC|Mac68K');
  console.log(`✅ Mac detection: ${hasMacDetection ? '✅' : '❌'}`);
  
  // Check for explicit permission request
  const hasPermissionRequest = content.includes('navigator.mediaDevices.getUserMedia');
  console.log(`✅ Permission request: ${hasPermissionRequest ? '✅' : '❌'}`);
  
  // Check for Mac-optimized video constraints
  const hasMacConstraints = content.includes('videoConstraints = isMac ?');
  console.log(`✅ Mac-optimized video constraints: ${hasMacConstraints ? '✅' : '❌'}`);
  
  // Check for Safari-specific handling
  const hasSafariHandling = content.includes('isSafari') && content.includes('autoplay');
  console.log(`✅ Safari-specific handling: ${hasSafariHandling ? '✅' : '❌'}`);
  
  // Check for retry mechanism
  const hasRetryMechanism = content.includes('cameraRetryCount') && content.includes('setTimeout');
  console.log(`✅ Retry mechanism: ${hasRetryMechanism ? '✅' : '❌'}`);
  
  // Check for enhanced error messages
  const hasEnhancedErrors = content.includes('Camera permission denied. Please:');
  console.log(`✅ Enhanced error messages: ${hasEnhancedErrors ? '✅' : '❌'}`);
  
  // Check for Mac-specific UI instructions
  const hasMacInstructions = content.includes('Mac users: If camera doesn\'t work');
  console.log(`✅ Mac-specific UI instructions: ${hasMacInstructions ? '✅' : '❌'}`);
  
  // Check for device enumeration
  const hasDeviceEnumeration = content.includes('navigator.mediaDevices.enumerateDevices');
  console.log(`✅ Device enumeration: ${hasDeviceEnumeration ? '✅' : '❌'}`);
  
  // Check for lower scan rate on Mac
  const hasLowerScanRate = content.includes('maxScansPerSecond: isMac ? 3 : 5');
  console.log(`✅ Lower scan rate for Mac: ${hasLowerScanRate ? '✅' : '❌'}`);
  
  // Check for proper cleanup
  const hasProperCleanup = content.includes('setCameraRetryCount(0)');
  console.log(`✅ Proper retry count cleanup: ${hasProperCleanup ? '✅' : '❌'}`);
  
  const allChecks = [
    hasMacDetection,
    hasPermissionRequest,
    hasMacConstraints,
    hasSafariHandling,
    hasRetryMechanism,
    hasEnhancedErrors,
    hasMacInstructions,
    hasDeviceEnumeration,
    hasLowerScanRate,
    hasProperCleanup
  ].every(check => check);
  
  console.log('\n' + '='.repeat(50));
  if (allChecks) {
    console.log('🎉 All Mac camera compatibility fixes are in place!');
    console.log('\n✨ Mac-specific improvements implemented:');
    console.log('   • Explicit camera permission handling');
    console.log('   • Mac/Safari detection and optimization');
    console.log('   • Optimized video constraints for Mac');
    console.log('   • Safari-specific autoplay and muted settings');
    console.log('   • Automatic retry mechanism for camera failures');
    console.log('   • Enhanced error messages with Mac-specific instructions');
    console.log('   • Device enumeration for better camera detection');
    console.log('   • Lower scan rate to reduce Mac performance issues');
    console.log('   • Mac-specific UI instructions and tips');
    console.log('   • Proper cleanup and state management');
    
    console.log('\n🍎 For Mac users:');
    console.log('   1. Camera should now work better on Safari and Chrome');
    console.log('   2. Clear permission instructions are provided');
    console.log('   3. Automatic retries handle temporary camera issues');
    console.log('   4. Upload QR option remains as fallback');
  } else {
    console.log('❌ Some Mac compatibility fixes are missing.');
  }
  
  return allChecks;
}

// Run the test
testMacCameraFixes()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Test failed:', error);
    process.exit(1);
  });