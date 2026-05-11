const database = require('./models/database');
const { generateVoucherQR } = require('./utils/helpers');
const fs = require('fs').promises;
const path = require('path');

async function regenerateAllVoucherQRs() {
    try {
        console.log('?? Regenerating all voucher QR codes with portal URLs...');
        
        // Get all active vouchers
        const vouchers = await database.all(`
            SELECT code FROM vouchers 
            WHERE is_used = 0 AND expires_at > datetime('now')
        `);
        
        console.log(\`?? Found \${vouchers.length} active vouchers to update\`);
        
        for (let i = 0; i < vouchers.length; i++) {
            const voucher = vouchers[i];
            console.log(\`?? [\${i+1}/\${vouchers.length}] Regenerating QR for voucher: \${voucher.code}\`);
            
            try {
                // Generate new QR with portal URL
                const newQrPath = await generateVoucherQR(voucher.code);
                
                // Update database with new QR path
                await database.run(
                    'UPDATE vouchers SET qr_code_path = ? WHERE code = ?',
                    [newQrPath, voucher.code]
                );
                
                console.log(\`? Updated QR for voucher \${voucher.code}\`);
                
            } catch (error) {
                console.error(\`? Failed to regenerate QR for voucher \${voucher.code}:\`, error);
            }
        }
        
        console.log('? Finished regenerating voucher QR codes');
        
    } catch (error) {
        console.error('Error regenerating voucher QRs:', error);
    }
}

regenerateAllVoucherQRs();
