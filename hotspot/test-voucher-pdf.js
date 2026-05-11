const { generateVoucherPDF } = require('./server/utils/pdfGenerator');
const fs = require('fs');
const path = require('path');

async function testPDFGeneration() {
  console.log('🖨️  Testing PDF generation...\n');

  // Test data - sample vouchers
  const testVouchers = [
    {
      id: 1,
      code: 'ABC12345',
      plan_id: 1,
      status: 'unused',
      expires_at: '2024-12-31 23:59:59',
      qr_path: null
    },
    {
      id: 2,
      code: 'DEF67890',
      plan_id: 1,
      status: 'unused',
      expires_at: '2024-12-31 23:59:59',
      qr_path: null
    },
    {
      id: 3,
      code: 'GHI11223',
      plan_id: 2,
      status: 'unused',
      expires_at: '2025-01-15 23:59:59',
      qr_path: null
    },
    {
      id: 4,
      code: 'JKL44556',
      plan_id: 2,
      status: 'unused',
      expires_at: null, // No expiry
      qr_path: null
    }
  ];

  const testPlan = {
    name: 'Premium WiFi Access',
    up_mbps: 100,
    down_mbps: 100
  };

  const hotelName = 'Sateva Hotspot';

  try {
    console.log(`📋 Generating PDF for ${testVouchers.length} vouchers...`);
    console.log(`🏨 Hotel: ${hotelName}`);
    console.log(`📊 Plan: ${testPlan.name} (${testPlan.up_mbps}/${testPlan.down_mbps} Mbps)`);
    console.log(`🌐 Portal URL: http://10.200.0.1:3001\n`);

    // Generate the PDF
    const pdfBuffer = await generateVoucherPDF(testVouchers, testPlan, hotelName);

    // Save the PDF
    const outputPath = path.join(__dirname, 'test-vouchers.pdf');
    fs.writeFileSync(outputPath, pdfBuffer);

    console.log('✅ PDF generated successfully!');
    console.log(`📄 File: ${outputPath}`);
    console.log(`📏 Size: ${(pdfBuffer.length / 1024).toFixed(2)} KB`);
    console.log('\n📋 PDF Contents:');
    console.log('  • 6 business card-sized vouchers per page (2x3 grid)');
    console.log('  • Compact design like business cards');
    console.log('  • Hotel logo (if logo.png exists)');
    console.log('  • QR codes for each voucher');
    console.log('  • Simplified instructions for users');
    console.log('  • Plan details and expiry dates');
    console.log('\n🖨️  Ready for printing!');

  } catch (error) {
    console.error('❌ PDF generation failed:', error.message);
  }
}

// Run the test
testPDFGeneration().then(() => {
  console.log('\n✨ Test completed!');
}).catch(error => {
  console.error('💥 Test failed:', error);
});
