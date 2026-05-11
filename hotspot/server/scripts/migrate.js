const bcrypt = require('bcryptjs');
const database = require('../models/database');
require('dotenv').config();

async function migrate() {
  try {
    console.log('Starting database migration...');
    
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    console.log('Creating default admin user...');
    const adminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@portal.local';
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
    
    const existingAdmin = await database.get(
      'SELECT id FROM users WHERE email = ? AND role = ?',
      [adminEmail, 'admin']
    );
    
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      await database.run(
        'INSERT INTO users (email, display_name, password_hash, role) VALUES (?, ?, ?, ?)',
        [adminEmail, 'Admin User', passwordHash, 'admin']
      );
      console.log(`Admin user created: ${adminEmail}`);
    } else {
      console.log('Admin user already exists');
    }
    
    console.log('Creating default plans...');
    const defaultPlans = [
      { name: '5M Plan', up_mbps: 5, down_mbps: 5, validity_seconds: 86400, bytes_quota: null },
      { name: '10M Plan', up_mbps: 10, down_mbps: 10, validity_seconds: 86400, bytes_quota: null },
      { name: '15M Plan', up_mbps: 15, down_mbps: 15, validity_seconds: 86400, bytes_quota: null },
      { name: 'Hourly 5M', up_mbps: 5, down_mbps: 5, validity_seconds: 3600, bytes_quota: 1073741824 },
    ];
    
    for (const plan of defaultPlans) {
      const existing = await database.get('SELECT id FROM plans WHERE name = ?', [plan.name]);
      if (!existing) {
        await database.run(
          'INSERT INTO plans (name, up_mbps, down_mbps, validity_seconds, bytes_quota) VALUES (?, ?, ?, ?, ?)',
          [plan.name, plan.up_mbps, plan.down_mbps, plan.validity_seconds, plan.bytes_quota]
        );
        console.log(`Plan created: ${plan.name}`);
      }
    }
    
    console.log('Migration completed successfully!');
    process.exit(0);
    
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();