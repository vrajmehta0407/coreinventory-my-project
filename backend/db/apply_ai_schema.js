/**
 * Applies the AI schema extensions to the existing SQLite database.
 * Run once: node backend/db/apply_ai_schema.js
 */
const path = require('path');
const fs   = require('fs');
const Database = require('better-sqlite3');

const DB_PATH  = path.join(__dirname, '../../db/inventory.sqlite');
const SQL_PATH = path.join(__dirname, 'ai_schema.sql');

if (!fs.existsSync(DB_PATH)) {
  console.error('❌ Database not found at:', DB_PATH);
  process.exit(1);
}

const db  = new Database(DB_PATH);
const sql = fs.readFileSync(SQL_PATH, 'utf8');

try {
  db.exec(sql);
  console.log('✅ AI schema applied successfully to', DB_PATH);
} catch (err) {
  console.error('❌ Failed to apply AI schema:', err.message);
  process.exit(1);
} finally {
  db.close();
}
