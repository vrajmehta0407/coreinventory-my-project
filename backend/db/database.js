const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const isLambda = !!process.env.LAMBDA_TASK_ROOT;

let dbPath;
if (isLambda) {
  dbPath = '/tmp/inventory.sqlite';
  const sourceDb = path.join(process.env.LAMBDA_TASK_ROOT, 'db', 'inventory.sqlite');
  if (!fs.existsSync(dbPath) && fs.existsSync(sourceDb)) {
    console.log('AWS Lambda: Copying SQLite database to writable /tmp volume...');
    fs.copyFileSync(sourceDb, dbPath);
  } else if (!fs.existsSync(dbPath)) {
    console.warn('AWS Lambda WARN: Source inventory.sqlite not found in bundle.');
  }
} else {
  require('dotenv').config({ path: path.join(__dirname, '../../.env') });
  const relativeDb = process.env.DB_PATH || './db/coreinventory.db';
  dbPath = path.resolve(__dirname, '../../', relativeDb);
}

const db = new Database(dbPath, {
  verbose: null
});

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

module.exports = db;
