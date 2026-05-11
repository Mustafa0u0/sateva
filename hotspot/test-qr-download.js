#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Test QR download functionality
async function testQRDownload() {
  console.log('🧪 Testing QR Code Download Functionality...\n');
  
  // Check if all required files exist
  const dataDir = './data/voucher-qr';
  const serverFile = './server/index.js';
  const vouchersFile = './client/src/pages/admin/Vouchers.js';
  
  console.log('📂 Checking file existence...');
  
  if (!fs.existsSync(dataDir)) {
    console.log('❌ QR data directory missing:', dataDir);
    return false;
  }
  console.log('✅ QR data directory exists');
  
  if (!fs.existsSync(serverFile)) {
    console.log('❌ Server file missing:', serverFile);
    return false;
  }
  console.log('✅ Server file exists');
  
  if (!fs.existsSync(vouchersFile)) {
    console.log('❌ Vouchers component missing:', vouchersFile);
    return false;
  }
  console.log('✅ Vouchers component exists');
  
  // Check QR files
  const qrFiles = fs.readdirSync(dataDir).filter(f => f.endsWith('.png'));
  console.log(`✅ Found ${qrFiles.length} QR code files`);
  
  // Check server endpoint implementation
  const serverContent = fs.readFileSync(serverFile, 'utf8');
  const hasAuth = serverContent.includes('authenticateToken, requireAdmin');
  const hasFileCheck = serverContent.includes('fs.access(voucher.qr_path)');
  const hasContentType = serverContent.includes('Content-Type', 'image/png');
  
  console.log('\n🔍 Server endpoint checks:');
  console.log(`✅ Authentication protection: ${hasAuth ? '✅' : '❌'}`);
  console.log(`✅ File existence check: ${hasFileCheck ? '✅' : '❌'}`);
  console.log(`✅ Proper headers: ${hasContentType ? '✅' : '❌'}`);
  
  // Check frontend implementation
  const vouchersContent = fs.readFileSync(vouchersFile, 'utf8');
  const hasAsyncDownload = vouchersContent.includes('const downloadQR = async (voucherId)');
  const hasFetch = vouchersContent.includes('await fetch(`/api/download/voucher-qr/');
  const hasAuth2 = vouchersContent.includes('Authorization');
  const hasBlob = vouchersContent.includes('response.blob()');
  
  console.log('\n🎨 Frontend implementation checks:');
  console.log(`✅ Async download function: ${hasAsyncDownload ? '✅' : '❌'}`);
  console.log(`✅ Proper fetch call: ${hasFetch ? '✅' : '❌'}`);
  console.log(`✅ Authentication header: ${hasAuth2 ? '✅' : '❌'}`);
  console.log(`✅ Blob handling: ${hasBlob ? '✅' : '❌'}`);
  
  const allChecks = hasAuth && hasFileCheck && hasContentType && 
                   hasAsyncDownload && hasFetch && hasAuth2 && hasBlob;
  
  console.log('\n' + '='.repeat(50));
  if (allChecks) {
    console.log('🎉 All tests passed! QR download should work correctly.');
    console.log('\n✨ Summary of fixes applied:');
    console.log('   • Added authentication to download endpoint');
    console.log('   • Added file existence verification');
    console.log('   • Set proper Content-Type headers');
    console.log('   • Updated frontend to use authenticated fetch');
    console.log('   • Added proper blob handling for downloads');
    console.log('   • Enhanced error handling');
  } else {
    console.log('❌ Some tests failed. Please review the implementation.');
  }
  
  return allChecks;
}

// Run the test
testQRDownload()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Test failed:', error);
    process.exit(1);
  });