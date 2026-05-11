#!/usr/bin/env node

const database = require('../models/database');

async function cleanupDatabase() {
  try {
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    console.log('🧹 Starting database cleanup...');
    
    // Get admin users to preserve them
    const adminUsers = await database.all('SELECT id, email, display_name FROM users WHERE role = "admin"');
    console.log(`📋 Found ${adminUsers.length} admin user(s) to preserve:`);
    adminUsers.forEach(admin => {
      console.log(`   - ${admin.display_name} (${admin.email || 'no email'})`);
    });
    
    // Clean up sessions first (references other tables)
    const sessionCount = await database.get('SELECT COUNT(*) as count FROM sessions');
    await database.run('DELETE FROM sessions');
    console.log(`🗑️  Deleted ${sessionCount.count} sessions`);
    
    // Clean up wg_peers for non-admin users
    const peerCount = await database.get(`
      SELECT COUNT(*) as count FROM wg_peers 
      WHERE user_id IN (SELECT id FROM users WHERE role != "admin")
    `);
    await database.run(`
      DELETE FROM wg_peers 
      WHERE user_id IN (SELECT id FROM users WHERE role != "admin")
    `);
    console.log(`🗑️  Deleted ${peerCount.count} WireGuard peers`);
    
    // Clean up vouchers
    const voucherCount = await database.get('SELECT COUNT(*) as count FROM vouchers');
    await database.run('DELETE FROM vouchers');
    console.log(`🗑️  Deleted ${voucherCount.count} vouchers`);
    
    // Clean up plans
    const planCount = await database.get('SELECT COUNT(*) as count FROM plans');
    await database.run('DELETE FROM plans');
    console.log(`🗑️  Deleted ${planCount.count} plans`);
    
    // Clean up non-admin users
    const userCount = await database.get('SELECT COUNT(*) as count FROM users WHERE role != "admin"');
    await database.run('DELETE FROM users WHERE role != "admin"');
    console.log(`🗑️  Deleted ${userCount.count} non-admin users`);
    
    // Clean up audit logs (optional - comment this out if you want to keep audit trail)
    const auditCount = await database.get('SELECT COUNT(*) as count FROM audit_logs');
    await database.run('DELETE FROM audit_logs');
    console.log(`🗑️  Deleted ${auditCount.count} audit log entries`);
    
    console.log('\n✨ Database cleanup completed!');
    console.log('\n📊 Remaining data:');
    
    // Show what's left
    const remainingUsers = await database.get('SELECT COUNT(*) as count FROM users');
    const remainingPlans = await database.get('SELECT COUNT(*) as count FROM plans');
    const remainingVouchers = await database.get('SELECT COUNT(*) as count FROM vouchers');
    const remainingSessions = await database.get('SELECT COUNT(*) as count FROM sessions');
    
    console.log(`   👤 Users: ${remainingUsers.count} (admin only)`);
    console.log(`   📋 Plans: ${remainingPlans.count}`);
    console.log(`   🎫 Vouchers: ${remainingVouchers.count}`);
    console.log(`   🔌 Sessions: ${remainingSessions.count}`);
    
    // Show preserved admin users
    if (adminUsers.length > 0) {
      console.log('\n✅ Preserved admin users:');
      adminUsers.forEach(admin => {
        console.log(`   - ${admin.display_name} (ID: ${admin.id})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
  } finally {
    await database.close();
  }
}

// Run if called directly
if (require.main === module) {
  cleanupDatabase();
}

module.exports = { cleanupDatabase };