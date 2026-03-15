require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, '../../', process.env.DB_PATH || './db/coreinventory.db');
const schemaPath = path.join(__dirname, 'schema.sql');

// Delete existing DB for fresh seed
if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Run schema
const schema = fs.readFileSync(schemaPath, 'utf8');
db.exec(schema);

console.log('📦 Seeding CoreInventory database...');

// Users
const insertUser = db.prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)`);
const adminHash = bcrypt.hashSync('admin123', 12);
const staffHash = bcrypt.hashSync('staff123', 12);
const adminId = insertUser.run('Admin User', 'admin@coreinventory.com', adminHash, 'inventory_manager').lastInsertRowid;
const staffId = insertUser.run('Staff User', 'staff@coreinventory.com', staffHash, 'warehouse_staff').lastInsertRowid;
console.log('✅ Users seeded');

// Warehouses
const insertWH = db.prepare(`INSERT INTO warehouses (name, address) VALUES (?, ?)`);
const wh1 = insertWH.run('Main Warehouse', '12 Industrial Ave').lastInsertRowid;
const wh2 = insertWH.run('Plant B', '45 Production Rd').lastInsertRowid;

// Locations
const insertLoc = db.prepare(`INSERT INTO locations (warehouse_id, name) VALUES (?, ?)`);
const loc1 = insertLoc.run(wh1, 'Main Store').lastInsertRowid;
const loc2 = insertLoc.run(wh1, 'Rack A').lastInsertRowid;
const loc3 = insertLoc.run(wh1, 'Rack B').lastInsertRowid;
const loc4 = insertLoc.run(wh2, 'Production Floor').lastInsertRowid;
const loc5 = insertLoc.run(wh2, 'Rack C').lastInsertRowid;
const loc6 = insertLoc.run(wh2, 'Dispatch Bay').lastInsertRowid;
console.log('✅ Warehouses & Locations seeded');

// Categories
const insertCat = db.prepare(`INSERT INTO categories (name, description) VALUES (?, ?)`);
const cat1 = insertCat.run('Raw Materials', 'Base materials for production').lastInsertRowid;
const cat2 = insertCat.run('Electronics', 'Electronic components and devices').lastInsertRowid;
const cat3 = insertCat.run('Packaging', 'Packing materials and supplies').lastInsertRowid;
const cat4 = insertCat.run('Tools', 'Hand tools and equipment').lastInsertRowid;
const cat5 = insertCat.run('Finished Goods', 'Ready-to-ship products').lastInsertRowid;
console.log('✅ Categories seeded');

// Products (20 total, 4 per category)
const insertProd = db.prepare(`INSERT INTO products (sku, name, category_id, unit_of_measure, min_stock_level) VALUES (?, ?, ?, ?, ?)`);
const insertStock = db.prepare(`INSERT INTO product_stock (product_id, location_id, quantity) VALUES (?, ?, ?)`);
const insertMovement = db.prepare(`INSERT INTO stock_movements (product_id, type, to_location_id, qty_change, reference_type, created_by) VALUES (?, 'receipt', ?, ?, 'seed', ?)`);

const products = [
  // Raw Materials
  { sku: 'RM-001', name: 'Steel Rod', cat: cat1, uom: 'kg', min: 50, stocks: [[loc1, 120], [loc2, 30]] },
  { sku: 'RM-002', name: 'Copper Wire', cat: cat1, uom: 'kg', min: 30, stocks: [[loc1, 25]] },  // low
  { sku: 'RM-003', name: 'Aluminium Sheet', cat: cat1, uom: 'pcs', min: 20, stocks: [[loc2, 0]] }, // out
  { sku: 'RM-004', name: 'Industrial Resin', cat: cat1, uom: 'litre', min: 15, stocks: [[loc1, 80]] },
  // Electronics
  { sku: 'EL-001', name: 'Circuit Board A', cat: cat2, uom: 'pcs', min: 50, stocks: [[loc3, 200], [loc4, 100]] },
  { sku: 'EL-002', name: 'LED Strip 5m', cat: cat2, uom: 'pcs', min: 20, stocks: [[loc3, 15]] }, // low
  { sku: 'EL-003', name: 'Power Relay', cat: cat2, uom: 'pcs', min: 10, stocks: [[loc3, 0]] }, // out
  { sku: 'EL-004', name: 'Sensor Module', cat: cat2, uom: 'pcs', min: 25, stocks: [[loc4, 60]] },
  // Packaging
  { sku: 'PK-001', name: 'Cardboard Box L', cat: cat3, uom: 'pcs', min: 100, stocks: [[loc6, 500], [loc3, 200]] },
  { sku: 'PK-002', name: 'Bubble Wrap Roll', cat: cat3, uom: 'pcs', min: 20, stocks: [[loc6, 18]] }, // low
  { sku: 'PK-003', name: 'Packing Tape', cat: cat3, uom: 'pcs', min: 30, stocks: [[loc6, 0]] }, // out
  { sku: 'PK-004', name: 'Foam Inserts', cat: cat3, uom: 'pcs', min: 50, stocks: [[loc5, 150]] },
  // Tools
  { sku: 'TL-001', name: 'Wrench Set', cat: cat4, uom: 'pcs', min: 5, stocks: [[loc4, 20]] },
  { sku: 'TL-002', name: 'Drill Bits Kit', cat: cat4, uom: 'pcs', min: 5, stocks: [[loc4, 3]] }, // low
  { sku: 'TL-003', name: 'Safety Gloves', cat: cat4, uom: 'pcs', min: 20, stocks: [[loc4, 0]] }, // out
  { sku: 'TL-004', name: 'Measuring Tape', cat: cat4, uom: 'pcs', min: 10, stocks: [[loc4, 35]] },
  // Finished Goods
  { sku: 'FG-001', name: 'Product Assembly X1', cat: cat5, uom: 'pcs', min: 10, stocks: [[loc6, 45]] },
  { sku: 'FG-002', name: 'Product Assembly X2', cat: cat5, uom: 'pcs', min: 15, stocks: [[loc6, 8]] }, // low
  { sku: 'FG-003', name: 'Product Assembly X3', cat: cat5, uom: 'pcs', min: 10, stocks: [[loc6, 0]] }, // out
  { sku: 'FG-004', name: 'Product Assembly X4', cat: cat5, uom: 'pcs', min: 5, stocks: [[loc6, 22]] },
];

const productIds = {};
for (const p of products) {
  const pid = insertProd.run(p.sku, p.name, p.cat, p.uom, p.min).lastInsertRowid;
  productIds[p.sku] = pid;
  for (const [locId, qty] of p.stocks) {
    if (qty > 0) {
      insertStock.run(pid, locId, qty);
      insertMovement.run(pid, locId, qty, adminId);
    }
  }
}
console.log('✅ Products & Stock seeded');

// Receipts
const insertReceipt = db.prepare(`INSERT INTO receipts (supplier, status, reference, notes, scheduled_date, validated_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`);
const insertRI = db.prepare(`INSERT INTO receipt_items (receipt_id, product_id, location_id, quantity) VALUES (?, ?, ?, ?)`);

const r1 = insertReceipt.run('Vendor A', 'done', 'PO-001', 'Monthly steel order', '2026-03-01', '2026-03-01', adminId).lastInsertRowid;
insertRI.run(r1, productIds['RM-001'], loc1, 50);
insertRI.run(r1, productIds['RM-004'], loc1, 30);

const r2 = insertReceipt.run('Tech Supplies Co', 'done', 'PO-002', 'Electronics batch', '2026-03-05', '2026-03-05', adminId).lastInsertRowid;
insertRI.run(r2, productIds['EL-001'], loc3, 100);
insertRI.run(r2, productIds['EL-004'], loc4, 20);

const r3 = insertReceipt.run('PackPro Inc', 'waiting', 'PO-003', null, '2026-03-16', null, staffId).lastInsertRowid;
insertRI.run(r3, productIds['PK-001'], loc6, 200);

const r4 = insertReceipt.run('Raw Corp', 'draft', null, 'Urgent request', '2026-03-20', null, staffId).lastInsertRowid;
insertRI.run(r4, productIds['RM-002'], loc1, 50);

const r5 = insertReceipt.run('ToolMaster Ltd', 'ready', 'PO-005', null, '2026-03-15', null, adminId).lastInsertRowid;
insertRI.run(r5, productIds['TL-001'], loc4, 10);
console.log('✅ Receipts seeded');

// Deliveries
const insertDel = db.prepare(`INSERT INTO deliveries (customer, status, reference, notes, scheduled_date, validated_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`);
const insertDI = db.prepare(`INSERT INTO delivery_items (delivery_id, product_id, location_id, quantity) VALUES (?, ?, ?, ?)`);

const d1 = insertDel.run('Acme Corp', 'done', 'SO-001', null, '2026-03-03', '2026-03-03', adminId).lastInsertRowid;
insertDI.run(d1, productIds['FG-001'], loc6, 5);

const d2 = insertDel.run('Beta Industries', 'done', 'SO-002', null, '2026-03-07', '2026-03-07', adminId).lastInsertRowid;
insertDI.run(d2, productIds['EL-001'], loc3, 50);

const d3 = insertDel.run('Gamma Retail', 'ready', 'SO-003', null, '2026-03-15', null, staffId).lastInsertRowid;
insertDI.run(d3, productIds['PK-001'], loc6, 100);

const d4 = insertDel.run('Delta Co', 'draft', null, null, '2026-03-20', null, staffId).lastInsertRowid;
insertDI.run(d4, productIds['FG-004'], loc6, 3);
console.log('✅ Deliveries seeded');

// Transfers
const insertTrans = db.prepare(`INSERT INTO transfers (from_location_id, to_location_id, status, notes, scheduled_date, validated_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`);
const insertTI = db.prepare(`INSERT INTO transfer_items (transfer_id, product_id, quantity) VALUES (?, ?, ?)`);

const t1 = insertTrans.run(loc1, loc4, 'done', 'Production needs', '2026-03-05', '2026-03-05', adminId).lastInsertRowid;
insertTI.run(t1, productIds['RM-001'], 20);

const t2 = insertTrans.run(loc3, loc5, 'waiting', null, '2026-03-16', null, staffId).lastInsertRowid;
insertTI.run(t2, productIds['EL-001'], 30);

const t3 = insertTrans.run(loc2, loc5, 'draft', null, '2026-03-18', null, staffId).lastInsertRowid;
insertTI.run(t3, productIds['RM-001'], 10);
console.log('✅ Transfers seeded');

// Stock Movements for done deliveries (subtract)
const insertMovOut = db.prepare(`INSERT INTO stock_movements (product_id, type, from_location_id, qty_change, reference_type, reference_id, created_by) VALUES (?, 'delivery', ?, ?, 'delivery', ?, ?)`);
insertMovOut.run(productIds['FG-001'], loc6, -5, d1, adminId);
insertMovOut.run(productIds['EL-001'], loc3, -50, d2, adminId);

// Stock Movements for done transfer
const insertMovT = db.prepare(`INSERT INTO stock_movements (product_id, type, from_location_id, to_location_id, qty_change, reference_type, reference_id, created_by) VALUES (?, 'transfer', ?, ?, ?, 'transfer', ?, ?)`);
insertMovT.run(productIds['RM-001'], loc1, loc4, -20, t1, adminId);

// Adjustments
const insertAdj = db.prepare(`INSERT INTO adjustments (product_id, location_id, system_qty, counted_qty, difference, reason, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`);
const insertMovAdj = db.prepare(`INSERT INTO stock_movements (product_id, type, from_location_id, to_location_id, qty_change, reference_type, reference_id, created_by) VALUES (?, 'adjustment', ?, ?, ?, 'adjustment', ?, ?)`);

const adjData = [
  { pid: productIds['RM-001'], loc: loc1, sys: 120, counted: 115, reason: 'damage' },
  { pid: productIds['EL-001'], loc: loc3, sys: 200, counted: 195, reason: 'theft' },
  { pid: productIds['PK-001'], loc: loc6, sys: 500, counted: 498, reason: 'correction' },
  { pid: productIds['TL-001'], loc: loc4, sys: 20, counted: 20, reason: 'correction' },
  { pid: productIds['FG-001'], loc: loc6, sys: 45, counted: 43, reason: 'damage' },
];

for (const a of adjData) {
  const diff = a.counted - a.sys;
  const adj = insertAdj.run(a.pid, a.loc, a.sys, a.counted, diff, a.reason, adminId);
  insertMovAdj.run(a.pid, a.loc, a.loc, diff, adj.lastInsertRowid, adminId);
  // Also update actual stock
  db.prepare(`INSERT OR IGNORE INTO product_stock (product_id, location_id, quantity) VALUES (?, ?, ?)`).run(a.pid, a.loc, a.counted);
  db.prepare(`UPDATE product_stock SET quantity = ? WHERE product_id = ? AND location_id = ?`).run(a.counted, a.pid, a.loc);
}
console.log('✅ Adjustments seeded');

db.close();
console.log('\n🎉 Database seeded successfully!');
console.log('\n📧 Login credentials:');
console.log('   admin@coreinventory.com / admin123  (inventory_manager)');
console.log('   staff@coreinventory.com / staff123  (warehouse_staff)');
