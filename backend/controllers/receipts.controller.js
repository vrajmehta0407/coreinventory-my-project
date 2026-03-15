const db = require('../db/database');
const { stockIn } = require('../utils/stock');
const { appendLedger } = require('../utils/ledger');

const list = (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let query = `SELECT r.*, u.name as created_by_name FROM receipts r LEFT JOIN users u ON r.created_by = u.id WHERE 1=1`;
    const params = [];
    if (status) { query += ` AND r.status = ?`; params.push(status); }
    query += ` ORDER BY r.created_at DESC`;
    const rows = db.prepare(query).all(...params);
    const total = rows.length;
    const data = rows.slice((page - 1) * limit, page * limit);
    res.json({ success: true, data, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) { next(err); }
};

const create = (req, res, next) => {
  try {
    const { supplier, reference, notes, scheduled_date, items = [] } = req.body;
    if (!supplier) return res.status(400).json({ success: false, error: 'Supplier required' });
    if (items.length === 0) return res.status(400).json({ success: false, error: 'At least one item required' });
    const r = db.prepare(`INSERT INTO receipts (supplier, reference, notes, scheduled_date, created_by) VALUES (?,?,?,?,?)`).run(supplier, reference || null, notes || null, scheduled_date || null, req.user.id);
    for (const item of items) {
      db.prepare(`INSERT INTO receipt_items (receipt_id, product_id, location_id, quantity) VALUES (?,?,?,?)`).run(r.lastInsertRowid, item.product_id, item.location_id, item.quantity);
    }
    const receipt = db.prepare(`SELECT * FROM receipts WHERE id = ?`).get(r.lastInsertRowid);
    const receiptItems = db.prepare(`SELECT * FROM receipt_items WHERE receipt_id = ?`).all(r.lastInsertRowid);
    res.status(201).json({ success: true, data: { ...receipt, items: receiptItems } });
  } catch (err) { next(err); }
};

const getOne = (req, res, next) => {
  try {
    const receipt = db.prepare(`SELECT r.*, u.name as created_by_name FROM receipts r LEFT JOIN users u ON r.created_by = u.id WHERE r.id = ?`).get(req.params.id);
    if (!receipt) return res.status(404).json({ success: false, error: 'Receipt not found' });
    const items = db.prepare(`SELECT ri.*, p.name as product_name, p.sku, p.unit_of_measure, l.name as location_name FROM receipt_items ri JOIN products p ON ri.product_id = p.id JOIN locations l ON ri.location_id = l.id WHERE ri.receipt_id = ?`).all(req.params.id);
    res.json({ success: true, data: { ...receipt, items } });
  } catch (err) { next(err); }
};

const update = (req, res, next) => {
  try {
    const receipt = db.prepare(`SELECT * FROM receipts WHERE id = ?`).get(req.params.id);
    if (!receipt) return res.status(404).json({ success: false, error: 'Not found' });
    if (['done', 'canceled'].includes(receipt.status)) return res.status(400).json({ success: false, error: 'Cannot edit a completed receipt' });
    const { supplier, reference, notes, scheduled_date, status, items } = req.body;
    db.prepare(`UPDATE receipts SET supplier=COALESCE(?,supplier), reference=COALESCE(?,reference), notes=COALESCE(?,notes), scheduled_date=COALESCE(?,scheduled_date), status=COALESCE(?,status) WHERE id=?`)
      .run(supplier, reference, notes, scheduled_date, status, req.params.id);
    if (items) {
      db.prepare(`DELETE FROM receipt_items WHERE receipt_id = ?`).run(req.params.id);
      for (const item of items) {
        db.prepare(`INSERT INTO receipt_items (receipt_id, product_id, location_id, quantity) VALUES (?,?,?,?)`).run(req.params.id, item.product_id, item.location_id, item.quantity);
      }
    }
    res.json({ success: true, data: db.prepare(`SELECT * FROM receipts WHERE id = ?`).get(req.params.id) });
  } catch (err) { next(err); }
};

const validate = (req, res, next) => {
  try {
    const receipt = db.prepare(`SELECT * FROM receipts WHERE id = ?`).get(req.params.id);
    if (!receipt) return res.status(404).json({ success: false, error: 'Not found' });
    if (receipt.status === 'done') return res.status(400).json({ success: false, error: 'Already validated' });
    if (receipt.status === 'canceled') return res.status(400).json({ success: false, error: 'Cannot validate canceled receipt' });
    const items = db.prepare(`SELECT * FROM receipt_items WHERE receipt_id = ?`).all(receipt.id);
    if (items.length === 0) return res.status(400).json({ success: false, error: 'No items to validate' });
    const doValidate = db.transaction(() => {
      for (const item of items) {
        stockIn(item.product_id, item.location_id, item.quantity);
        appendLedger({ productId: item.product_id, type: 'receipt', toLocationId: item.location_id, qtyChange: item.quantity, referenceType: 'receipt', referenceId: receipt.id, createdBy: req.user.id });
      }
      db.prepare(`UPDATE receipts SET status='done', validated_at=CURRENT_TIMESTAMP WHERE id=?`).run(receipt.id);
    });
    doValidate();
    res.json({ success: true, message: `Receipt validated. Stock updated for ${items.length} products.` });
  } catch (err) { next(err); }
};

const cancel = (req, res, next) => {
  try {
    const receipt = db.prepare(`SELECT * FROM receipts WHERE id = ?`).get(req.params.id);
    if (!receipt) return res.status(404).json({ success: false, error: 'Not found' });
    if (receipt.status === 'done') return res.status(400).json({ success: false, error: 'Cannot cancel a completed receipt' });
    db.prepare(`UPDATE receipts SET status='canceled' WHERE id=?`).run(req.params.id);
    res.json({ success: true, message: 'Receipt canceled.' });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, validate, cancel };
