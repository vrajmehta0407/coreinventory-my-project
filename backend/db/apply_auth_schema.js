/**
 * Applies auth_schema.sql to the existing SQLite database.
 * Safe to run multiple times — all statements use IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
 * Run: node backend/db/apply_auth_schema.js
 */
const path     = require('path');
const fs       = require('fs');
const Database = require('better-sqlite3');

require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const DB_PATH  = path.resolve(__dirname, '../../', process.env.DB_PATH || './db/inventory.sqlite');
const SQL_PATH = path.join(__dirname, 'auth_schema.sql');

if (!fs.existsSync(DB_PATH)) {
  console.error('❌ Database not found at:', DB_PATH);
  process.exit(1);
}

const db  = new Database(DB_PATH);
const sql = fs.readFileSync(SQL_PATH, 'utf8');

// Split and run each statement separately so we can handle per-statement errors
// (ALTER TABLE ADD COLUMN IF NOT EXISTS is only supported in SQLite 3.37+)
const stmts = sql.split(';').map(s => s.trim()).filter(Boolean);

let success = 0, skipped = 0, failed = 0;
for (const stmt of stmts) {
  try {
    db.exec(stmt + ';');
    success++;
  } catch (err) {
    // Ignore "duplicate column" and "already exists" errors (idempotent)
    if (err.message.includes('duplicate column') || err.message.includes('already exists')) {
      skipped++;
    } else {
      console.warn('  ⚠️  Skipped:', err.message.slice(0, 80));
      failed++;
    }
  }
}

db.close();
console.log(`✅ Auth schema applied: ${success} succeeded, ${skipped} already existed, ${failed} warnings.`);
