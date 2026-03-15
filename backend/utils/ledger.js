const db = require('../db/database');

function appendLedger({ productId, type, fromLocationId = null, toLocationId = null, qtyChange, referenceType = null, referenceId = null, createdBy = null }) {
  db.prepare(`
    INSERT INTO stock_movements (product_id, type, from_location_id, to_location_id, qty_change, reference_type, reference_id, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(productId, type, fromLocationId, toLocationId, qtyChange, referenceType, referenceId, createdBy);
}

module.exports = { appendLedger };
