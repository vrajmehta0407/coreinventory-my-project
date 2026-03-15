require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const db = require('./database.js');

// Show existing columns
const cols = db.prepare('PRAGMA table_info(users)').all();
console.log('Existing users columns:', cols.map(c => c.name).join(', '));

// Try adding each column individually — ignore if already exists
const newColumns = [
  "ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0",
  "ALTER TABLE users ADD COLUMN avatar_url TEXT",
  "ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER DEFAULT 0",
  "ALTER TABLE users ADD COLUMN locked_until DATETIME",
  "ALTER TABLE users ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP",
];

const existingNames = cols.map(c => c.name);
for (const stmt of newColumns) {
  const colName = stmt.match(/ADD COLUMN (\w+)/)[1];
  if (existingNames.includes(colName)) {
    console.log(`  ✅ Column '${colName}' already exists — skipped`);
    continue;
  }
  try {
    db.exec(stmt);
    console.log(`  ✅ Added column '${colName}'`);
  } catch (e) {
    console.log(`  ⚠️  ${colName}: ${e.message}`);
  }
}

console.log('\nDone. Final columns:', db.prepare('PRAGMA table_info(users)').all().map(c => c.name).join(', '));
db.close();
