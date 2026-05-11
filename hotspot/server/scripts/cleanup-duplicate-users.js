#!/usr/bin/env node

const database = require('../models/database');

async function cleanupDuplicateUsers() {
  try {
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    console.log('🧹 Cleaning up duplicate users...');
    
    // Find duplicate users (same email)
    const duplicates = await database.all(`
      SELECT email, COUNT(*) as count 
      FROM users 
      WHERE email IS NOT NULL 
      GROUP BY email 
      HAVING COUNT(*) > 1
    `);
    
    if (duplicates.length === 0) {
      console.log('✅ No duplicate users found');
      return;
    }
    
    console.log(`Found ${duplicates.length} duplicate email(s):`);
    
    for (const duplicate of duplicates) {
      console.log(`  📧 ${duplicate.email} (${duplicate.count} users)`);
      
      // Get all users with this email, ordered by creation date (keep the oldest)
      const users = await database.all(
        'SELECT * FROM users WHERE email = ? ORDER BY created_at ASC',
        [duplicate.email]
      );
      
      // Keep the first one, delete the rest
      const keepUser = users[0];
      const deleteUsers = users.slice(1);
      
      console.log(`    ✅ Keeping user ID ${keepUser.id} (created: ${keepUser.created_at})`);
      
      for (const deleteUser of deleteUsers) {
        console.log(`    🗑️  Deleting user ID ${deleteUser.id} (created: ${deleteUser.created_at})`);
        
        // Clean up related data
        await database.run('DELETE FROM sessions WHERE user_id = ?', [deleteUser.id]);
        await database.run('DELETE FROM wg_peers WHERE user_id = ?', [deleteUser.id]);
        await database.run('UPDATE vouchers SET used_by_user_id = NULL WHERE used_by_user_id = ?', [deleteUser.id]);
        
        // Delete the user
        await database.run('DELETE FROM users WHERE id = ?', [deleteUser.id]);
      }
    }
    
    console.log('✨ Cleanup completed!');
    
    // Show current user count
    const userCount = await database.get('SELECT COUNT(*) as count FROM users');
    console.log(`📊 Total users now: ${userCount.count}`);
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
  } finally {
    await database.close();
  }
}

// Run if called directly
if (require.main === module) {
  cleanupDuplicateUsers();
}

module.exports = { cleanupDuplicateUsers };