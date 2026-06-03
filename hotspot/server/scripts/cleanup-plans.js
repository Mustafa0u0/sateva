#!/usr/bin/env node

const database = require('../models/database');

async function cleanupPlans() {
  try {
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    console.log('🧹 Starting plans cleanup...');
    
    // Get plan IDs to delete
    const plansToDelete = await database.all(
      "SELECT id, name FROM plans WHERE name NOT IN ('testing1G', '10M')"
    );
    
    if (plansToDelete.length === 0) {
      console.log('✓ No other plans to delete.');
      return;
    }
    
    console.log(`📋 Found ${plansToDelete.length} plan(s) to delete:`);
    plansToDelete.forEach(plan => {
      console.log(`   - ${plan.name} (ID: ${plan.id})`);
    });
    
    const planIds = plansToDelete.map(p => p.id);
    const placeholders = planIds.map(() => '?').join(',');
    
    // 1. Delete associated voucher usage history (due to foreign key constraints)
    const historyResult = await database.run(
      `DELETE FROM voucher_usage_history WHERE voucher_id NOT IN (
        SELECT id FROM vouchers WHERE plan_id IN (
          SELECT id FROM plans WHERE name IN ('testing1G', '10M')
        )
      )`
    );
    console.log(`🗑️ Deleted ${historyResult.changes} associated voucher usage history records`);

    // 2. Delete associated sessions
    const sessionResult = await database.run(
      `DELETE FROM sessions WHERE plan_id IN (${placeholders})`,
      planIds
    );
    console.log(`🗑️ Deleted ${sessionResult.changes} associated sessions`);
    
    // 3. Delete associated vouchers
    const voucherResult = await database.run(
      `DELETE FROM vouchers WHERE plan_id IN (${placeholders})`,
      planIds
    );
    console.log(`🗑️ Deleted ${voucherResult.changes} associated vouchers`);
    
    // 4. Delete plans
    const planResult = await database.run(
      `DELETE FROM plans WHERE id IN (${placeholders})`,
      planIds
    );
    console.log(`🗑️ Deleted ${planResult.changes} plans`);
    
    console.log('\n✨ Plans cleanup completed successfully!');
    
  } catch (error) {
    console.error('❌ Plans cleanup failed:', error);
  } finally {
    await database.close();
  }
}

if (require.main === module) {
  cleanupPlans();
}

module.exports = { cleanupPlans };
