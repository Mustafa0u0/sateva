#!/usr/bin/env node

const database = require('../models/database');
const path = require('path');

async function createDefaultPlans() {
  try {
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    const defaultPlans = [
      {
        name: '5M Daily',
        up_mbps: 5,
        down_mbps: 5,
        validity_seconds: 24 * 60 * 60, // 1 day
        bytes_quota: null, // No data limit
        price: 0
      },
      {
        name: '10M Daily',
        up_mbps: 10,
        down_mbps: 10,
        validity_seconds: 24 * 60 * 60, // 1 day
        bytes_quota: null, // No data limit
        price: 0
      },
      {
        name: '15M Daily',
        up_mbps: 15,
        down_mbps: 15,
        validity_seconds: 24 * 60 * 60, // 1 day
        bytes_quota: null, // No data limit
        price: 0
      },
      {
        name: '5M Weekly',
        up_mbps: 5,
        down_mbps: 5,
        validity_seconds: 7 * 24 * 60 * 60, // 7 days
        bytes_quota: null,
        price: 0
      },
      {
        name: '10M Weekly',
        up_mbps: 10,
        down_mbps: 10,
        validity_seconds: 7 * 24 * 60 * 60, // 7 days
        bytes_quota: null,
        price: 0
      },
      {
        name: '15M Weekly',
        up_mbps: 15,
        down_mbps: 15,
        validity_seconds: 7 * 24 * 60 * 60, // 7 days
        bytes_quota: null,
        price: 0
      },
      {
        name: '5M Limited (10GB)',
        up_mbps: 5,
        down_mbps: 5,
        validity_seconds: 30 * 24 * 60 * 60, // 30 days
        bytes_quota: 10 * 1024 * 1024 * 1024, // 10GB
        price: 0
      },
      {
        name: '10M Limited (25GB)',
        up_mbps: 10,
        down_mbps: 10,
        validity_seconds: 30 * 24 * 60 * 60, // 30 days
        bytes_quota: 25 * 1024 * 1024 * 1024, // 25GB
        price: 0
      },
      {
        name: '15M Limited (50GB)',
        up_mbps: 15,
        down_mbps: 15,
        validity_seconds: 30 * 24 * 60 * 60, // 30 days
        bytes_quota: 50 * 1024 * 1024 * 1024, // 50GB
        price: 0
      }
    ];

    console.log('Creating default plans...');
    
    for (const plan of defaultPlans) {
      try {
        // Check if plan already exists
        const existingPlan = await database.get(
          'SELECT id FROM plans WHERE name = ?',
          [plan.name]
        );
        
        if (existingPlan) {
          console.log(`Plan "${plan.name}" already exists, skipping...`);
          continue;
        }
        
        const result = await database.run(
          `INSERT INTO plans (name, up_mbps, down_mbps, validity_seconds, bytes_quota, price) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [plan.name, plan.up_mbps, plan.down_mbps, plan.validity_seconds, plan.bytes_quota, plan.price]
        );
        
        console.log(`✓ Created plan: ${plan.name} (ID: ${result.id})`);
      } catch (error) {
        console.error(`Error creating plan "${plan.name}":`, error.message);
      }
    }
    
    console.log('\nDefault plans creation completed!');
    
    // Display summary
    const allPlans = await database.all('SELECT * FROM plans ORDER BY up_mbps, validity_seconds');
    console.log('\nCurrent plans in database:');
    console.log('ID\tName\t\t\tSpeed\t\tValidity\tQuota');
    console.log('-----------------------------------------------------------');
    
    allPlans.forEach(plan => {
      const speed = `${plan.up_mbps}/${plan.down_mbps}M`;
      const validity = plan.validity_seconds / (24 * 60 * 60) === 1 ? '1 day' : 
                      plan.validity_seconds / (24 * 60 * 60) === 7 ? '7 days' : 
                      plan.validity_seconds / (24 * 60 * 60) === 30 ? '30 days' : 
                      `${plan.validity_seconds}s`;
      const quota = plan.bytes_quota ? `${plan.bytes_quota / (1024 * 1024 * 1024)}GB` : 'Unlimited';
      
      console.log(`${plan.id}\t${plan.name.padEnd(20)}\t${speed.padEnd(10)}\t${validity.padEnd(10)}\t${quota}`);
    });
    
  } catch (error) {
    console.error('Error creating default plans:', error);
    process.exit(1);
  } finally {
    await database.close();
  }
}

// Run if called directly
if (require.main === module) {
  createDefaultPlans();
}

module.exports = { createDefaultPlans };