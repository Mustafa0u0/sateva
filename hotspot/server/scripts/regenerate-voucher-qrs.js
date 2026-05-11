const database = require('../models/database');
const { generateVoucherQR } = require('../utils/helpers');
const fs = require('fs').promises;
const path = require('path');

async function regenerateAllVoucherQRs() {
  try {
    console.log('?? Regenerating all voucher QR codes with portal URLs...');
    
    // Initialize database
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    // Get all active vouchers (get all unused, we'll filter expired ones in code)
    const vouchers = await database.all(`
      SELECT id, code, qr_path, expires_at FROM vouchers 
      WHERE status = 'unused'
    `);
    
    // Filter out expired vouchers in JavaScript
    const now = new Date();
    const activeVouchers = vouchers.filter(voucher => {
      if (!voucher.expires_at) return true; // No expiry = active
      const expiryDate = new Date(voucher.expires_at);
      return expiryDate > now;
    });
    
    console.log(?? Found ${activeVouchers.length} active vouchers to update);
    
    let updated = 0;
    let failed = 0;
    
    for (let i = 0; i < activeVouchers.length; i++) {
      const voucher = activeVouchers[i];
      console.log(?? [${i+1}/${activeVouchers.length}] Regenerating QR for voucher: ${voucher.code});
      
      try {
        // Generate new QR with portal URL
        const newQrPath = await generateVoucherQR(voucher.code);
        
        // Delete old QR file if it exists
        if (voucher.qr_path) {
          try {
            await fs.unlink(voucher.qr_path);
            console.log(??  Deleted old QR: ${voucher.qr_path});
          } catch (error) {
            // Old file might not exist, that's okay
          }
        }
        
        // Update database with new QR path
        await database.run(
          'UPDATE vouchers SET qr_path = ? WHERE id = ?',
          [newQrPath, voucher.id]
        );
        
        console.log(? Updated QR for voucher ${voucher.code} -> ${newQrPath});
        updated++;
        
      } catch (error) {
        console.error(? Failed to regenerate QR for voucher ${voucher.code}:, error.message);
        failed++;
      }
    }
    
    console.log('\n?? Regeneration Summary:');
    console.log(? Successfully updated: ${updated} vouchers);
    if (failed > 0) {
      console.log(? Failed to update: ${failed} vouchers);
    }
    
    console.log('\n?? New QR codes now contain portal URLs like:');
    console.log('   http://portal-api:3001/?voucher=ABC12345');
    console.log('\n?? When users scan QR codes:');
    console.log('   1. QR opens portal with voucher pre-filled');
    console.log('   2. User manually clicks "Activate Internet Access"');
    console.log('   3. User gets instant internet access');
    
  } catch (error) {
    console.error('? Error regenerating voucher QRs:', error);
    process.exit(1);
  } finally {
    await database.close();
  }
}

// Run if called directly
if (require.main === module) {
  regenerateAllVoucherQRs()
    .then(() => {
      console.log('\n? Voucher QR regeneration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n? Voucher QR regeneration failed:', error);
      process.exit(1);
    });
}

module.exports = { regenerateAllVoucherQRs };
