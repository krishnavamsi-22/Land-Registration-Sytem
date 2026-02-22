const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../backend/negotiations.db');

if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
  console.log('✓ Database reset successfully');
} else {
  console.log('✓ No database file found');
}
