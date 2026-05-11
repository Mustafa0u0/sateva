const database = require('../models/database');

async function addUsernameColumn() {
  try {
    console.log('Adding username column to users table...');
    
    // Check if username column already exists
    const tableInfo = await database.all("PRAGMA table_info(users)");
    const hasUsernameColumn = tableInfo.some(column => column.name === 'username');
    
    if (hasUsernameColumn) {
      console.log('Username column already exists');
    } else {
      // Add username column
      await database.run("ALTER TABLE users ADD COLUMN username TEXT");
      console.log('Username column added successfully');
    }
    
    // Set username for existing admin users
    await database.run("UPDATE users SET username = 'admin' WHERE role = 'admin' AND username IS NULL");
    console.log('Admin username updated');
    
    console.log('Migration completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await database.close();
  }
}

if (require.main === module) {
  database.init().then(() => {
    addUsernameColumn();
  });
}

module.exports = addUsernameColumn;