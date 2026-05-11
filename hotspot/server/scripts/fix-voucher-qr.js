#!/usr/bin/env node

const path = require('path');
const database = require('../models/database');
const { generateVoucherQR } = require('../utils/helpers');

async function fixVoucherQRCodes() {
  try {
    console.log('🔧 Starting voucher QR code fix...');
    
    // Initialize database
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    // Find vouchers without QR codes
    const vouchersWithoutQR = await database.all(`
      SELECT id, code FROM vouchers 
      WHERE qr_path IS NULL OR qr_path = ''
    `);
    
    if (vouchersWithoutQR.length === 0) {
      console.log('✅ All vouchers already have QR codes!');
      return;
    }
    
    console.log(`📋 Found ${vouchersWithoutQR.length} vouchers without QR codes`);
    
    let fixed = 0;
    let errors = 0;
    
    for (const voucher of vouchersWithoutQR) {
      try {
        console.log(`🔄 Generating QR code for voucher ${voucher.id} (${voucher.code})...`);
        
        // Generate QR code
        const qrPath = await generateVoucherQR(voucher.code);
        
        // Update database with QR path
        await database.run(
          'UPDATE vouchers SET qr_path = ? WHERE id = ?',
          [qrPath, voucher.id]
        );
        
        console.log(`✅ Fixed voucher ${voucher.id}: ${qrPath}`);
        fixed++;
        
      } catch (error) {
        console.error(`❌ Failed to fix voucher ${voucher.id}:`, error.message);
        errors++;
      }
    }
    
    console.log(`\n📊 Summary:`);
    console.log(`   ✅ Fixed: ${fixed} vouchers`);
    console.log(`   ❌ Errors: ${errors} vouchers`);
    console.log(`   📱 Total QR codes should now be available for download`);
    
  } catch (error) {
    console.error('💥 Script failed:', error);
    process.exit(1);
  } finally {
    await database.close();
  }
}

// Run the script
if (require.main === module) {
  fixVoucherQRCodes()
    .then(() => {
      console.log('🎉 QR code fix completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script failed:', error);
      process.exit(1);
    });
}

module.exports = { fixVoucherQRCodes };