/**
 * seed_ai_data.js
 * Injects manual mock data (products and movements) into the SQLite database
 * so the AI Insights (forecasting, dead stock, etc.) have data to process.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('./database');

console.log('Seeding manual data for AI Insights...');

db.transaction(() => {
  // 1. Create a dummy category
  db.prepare(`INSERT OR IGNORE INTO categories (name, description) VALUES ('Electronics', 'Smart devices')`).run();
  const catId = db.prepare(`SELECT id FROM categories WHERE name = 'Electronics'`).get().id;

  // 2. Create a dummy product
  db.prepare(`INSERT OR IGNORE INTO products (sku, name, category_id, unit_of_measure, min_stock_level) VALUES ('MOCK-SKU-001', 'AI Test Product', ?, 'pcs', 50)`).run(catId);
  const prodId = db.prepare(`SELECT id FROM products WHERE sku = 'MOCK-SKU-001'`).get().id;
  
  // 3. Set initial product stock
  db.prepare(`INSERT OR IGNORE INTO warehouses (name) VALUES ('Main Warehouse')`).run();
  const whId = db.prepare(`SELECT id FROM warehouses WHERE name = 'Main Warehouse'`).get().id;
  
  db.prepare(`INSERT OR IGNORE INTO locations (warehouse_id, name) VALUES (?, 'A1')`).run(whId);
  const locId = db.prepare(`SELECT id FROM locations WHERE warehouse_id = ? AND name = 'A1'`).get(whId).id;

  db.prepare(`INSERT OR IGNORE INTO product_stock (product_id, location_id, quantity) VALUES (?, ?, 150)`).run(prodId, locId);

  // 4. Insert historical movements (sales/demand) for the last 60 days
  // ARIMA needs at least a few dozen data points to forecast reliably
  // We use type = 'delivery' to indicate outgoing stock. qty_change should probably be negative, but let's check the forecast logic. It usually calculates absolute qty_change for deliveries. Let's use negative for deliveries standard.
  const insertMove = db.prepare(`INSERT INTO stock_movements (product_id, type, qty_change, reference_type, created_at) VALUES (?, 'delivery', ?, 'MOCK-SALE', ?)`);
  
  // Clear old mock data just in case
  db.prepare(`DELETE FROM stock_movements WHERE reference_type = 'MOCK-SALE'`).run();

  let currentDate = new Date();
  currentDate.setDate(currentDate.getDate() - 60);

  let totalInserted = 0;
  for (let i = 0; i < 60; i++) {
    // Random demand between 5 and 20 units per day
    const qty = Math.floor(Math.random() * 15) + 5;
    const dateStr = currentDate.toISOString().slice(0, 19).replace('T', ' '); // YYYY-MM-DD HH:MM:SS
    
    insertMove.run(prodId, -qty, dateStr); // negative qty change for delivery
    currentDate.setDate(currentDate.getDate() + 1);
    totalInserted++;
  }

  console.log(`✅ Inserted ${totalInserted} historical movement records for Product ID ${prodId} ("AI Test Product")`);
})();

db.close();
console.log('Done. AI Insights should now display data for "AI Test Product" immediately.');
