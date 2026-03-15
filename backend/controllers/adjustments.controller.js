const db = require('../db/database');
const { stockSet } = require('../utils/stock');
const { appendLedger } = require('../utils/ledger');

const list = (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT a.*, p.name as product_name, p.sku, l.name as location_name, u.name as created_by_name FROM adjustments a JOIN products p ON a.product_id=p.id JOIN locations l ON a.location_id=l.id LEFT JOIN users u ON a.created_by=u.id ORDER BY a.created_at DESC`).all();
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const create = (req, res, next) => {
  try {
    const { product_id, location_id, counted_qty, reason } = req.body;
    if (!product_id || !location_id || counted_qty === undefined || !reason) return res.status(400).json({ success: false, error: 'product_id, location_id, counted_qty and reason required' });
    const valid_reasons = ['damage', 'theft', 'correction', 'other'];
    if (!valid_reasons.includes(reason)) return res.status(400).json({ success: false, error: `Reason must be one of: ${valid_reasons.join(', ')}` });
    const stock = db.prepare(`SELECT quantity FROM product_stock WHERE product_id=? AND location_id=?`).get(product_id, location_id);
    const system_qty = stock ? stock.quantity : 0;
    const difference = counted_qty - system_qty;
    const r = db.prepare(`INSERT INTO adjustments (product_id, location_id, system_qty, counted_qty, difference, reason, created_by) VALUES (?,?,?,?,?,?,?)`).run(product_id, location_id, system_qty, counted_qty, difference, reason, req.user.id);
    db.transaction(() => {
      stockSet(product_id, location_id, counted_qty);
      appendLedger({ productId: product_id, type: 'adjustment', fromLocationId: location_id, toLocationId: location_id, qtyChange: difference, referenceType: 'adjustment', referenceId: r.lastInsertRowid, createdBy: req.user.id });
    })();
    res.status(201).json({ success: true, data: db.prepare(`SELECT * FROM adjustments WHERE id=?`).get(r.lastInsertRowid) });
  } catch (err) { next(err); }
};

const getOne = (req, res, next) => {
  try {
    const a = db.prepare(`SELECT a.*, p.name as product_name, p.sku, l.name as location_name FROM adjustments a JOIN products p ON a.product_id=p.id JOIN locations l ON a.location_id=l.id WHERE a.id=?`).get(req.params.id);
    if (!a) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: a });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne };
