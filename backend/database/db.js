const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../negotiations.db'));

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS negotiations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    land_id INTEGER NOT NULL,
    buyer_address TEXT NOT NULL,
    seller_address TEXT NOT NULL,
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    negotiation_id INTEGER NOT NULL,
    sender_address TEXT NOT NULL,
    message_type TEXT NOT NULL,
    content TEXT NOT NULL,
    proposed_price TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_read INTEGER DEFAULT 0,
    FOREIGN KEY (negotiation_id) REFERENCES negotiations(id)
  );

  CREATE TABLE IF NOT EXISTS land_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    land_id INTEGER NOT NULL,
    image_filename TEXT NOT NULL,
    image_url TEXT NOT NULL,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_negotiations_buyer ON negotiations(buyer_address);
  CREATE INDEX IF NOT EXISTS idx_negotiations_seller ON negotiations(seller_address);
  CREATE INDEX IF NOT EXISTS idx_negotiations_land ON negotiations(land_id);
  CREATE INDEX IF NOT EXISTS idx_messages_negotiation ON messages(negotiation_id);
  CREATE INDEX IF NOT EXISTS idx_land_images_land ON land_images(land_id);
`);

console.log('Database initialized successfully');

module.exports = db;
