#!/usr/bin/env node

const database = require('../models/database');

async function createWGPeersTable() {
  try {
    console.log('Creating wg_peers table...');
    
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    // Create WireGuard peers table
    await database.run(`
      CREATE TABLE IF NOT EXISTS wg_peers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        public_key TEXT UNIQUE NOT NULL,
        private_key TEXT NOT NULL,
        ip_cidr TEXT UNIQUE NOT NULL,
        conf_path TEXT,
        qr_png_path TEXT,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'deleted')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    console.log('✅ wg_peers table created successfully');
    
    // Create trigger to update updated_at
    await database.run(`
      CREATE TRIGGER IF NOT EXISTS update_wg_peers_updated_at
      AFTER UPDATE ON wg_peers
      BEGIN
        UPDATE wg_peers SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
      END
    `);
    
    console.log('✅ wg_peers update trigger created');
    
    // Migrate existing users to WG peers if they have WireGuard configs
    console.log('Checking for existing WireGuard configurations to migrate...');
    
    const existingUsers = await database.all(`
      SELECT u.*, w.* FROM users u 
      LEFT JOIN wg_peers w ON u.id = w.id 
      WHERE u.role = 'user' AND w.id IS NULL
    `);
    
    console.log(`Found ${existingUsers.length} users that might need WG peer migration`);
    
    await database.close();
    console.log('✅ Migration completed successfully');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  createWGPeersTable();
}

module.exports = createWGPeersTable;