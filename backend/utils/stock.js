const db = require('../db/database');

function stockIn(productId, locationId, qty) {
  db.prepare(`
    INSERT INTO product_stock (product_id, location_id, quantity)
    VALUES (?, ?, ?)
    ON CONFLICT(product_id, location_id)
    DO UPDATE SET quantity = quantity + excluded.quantity
  `).run(productId, locationId, qty);
}

function stockOut(productId, locationId, qty) {
  const row = db.prepare(
    `SELECT quantity FROM product_stock WHERE product_id = ? AND location_id = ?`
  ).get(productId, locationId);

  if (!row || row.quantity < qty) {
    throw new Error(`Insufficient stock for product ${productId} at location ${locationId}`);
  }

  db.prepare(
    `UPDATE product_stock SET quantity = quantity - ? WHERE product_id = ? AND location_id = ?`
  ).run(qty, productId, locationId);
}

function stockSet(productId, locationId, qty) {
  db.prepare(`
    INSERT INTO product_stock (product_id, location_id, quantity)
    VALUES (?, ?, ?)
    ON CONFLICT(product_id, location_id)
    DO UPDATE SET quantity = excluded.quantity
  `).run(productId, locationId, qty);
}

module.exports = { stockIn, stockOut, stockSet };
