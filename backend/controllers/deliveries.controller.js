const db = require('../db/database');
const { stockOut } = require('../utils/stock');
const { appendLedger } = require('../utils/ledger');

const list = (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let query = `SELECT d.*, u.name as created_by_name FROM deliveries d LEFT JOIN users u ON d.created_by = u.id WHERE 1=1`;
    const params = [];
    if (status) { query += ` AND d.status = ?`; params.push(status); }
    query += ` ORDER BY d.created_at DESC`;
    const rows = db.prepare(query).all(...params);
    res.json({ success: true, data: rows.slice((page - 1) * limit, page * limit), pagination: { page: parseInt(page), limit: parseInt(limit), total: rows.length } });
  } catch (err) { next(err); }
};

const create = (req, res, next) => {
  try {
    const { customer, reference, notes, scheduled_date, items = [] } = req.body;
    if (!customer) return res.status(400).json({ success: false, error: 'Customer required' });
    if (!items.length) return res.status(400).json({ success: false, error: 'At least one item required' });
    const r = db.prepare(`INSERT INTO deliveries (customer, reference, notes, scheduled_date, created_by) VALUES (?,?,?,?,?)`).run(customer, reference || null, notes || null, scheduled_date || null, req.user.id);
    for (const item of items) {
      db.prepare(`INSERT INTO delivery_items (delivery_id, product_id, location_id, quantity) VALUES (?,?,?,?)`).run(r.lastInsertRowid, item.product_id, item.location_id, item.quantity);
    }
    res.status(201).json({ success: true, data: { ...db.prepare(`SELECT * FROM deliveries WHERE id=?`).get(r.lastInsertRowid), items } });
  } catch (err) { next(err); }
};

const getOne = (req, res, next) => {
  try {
    const delivery = db.prepare(`SELECT d.*, u.name as created_by_name FROM deliveries d LEFT JOIN users u ON d.created_by = u.id WHERE d.id = ?`).get(req.params.id);
    if (!delivery) return res.status(404).json({ success: false, error: 'Not found' });
    const items = db.prepare(`SELECT di.*, p.name as product_name, p.sku, p.unit_of_measure, l.name as location_name FROM delivery_items di JOIN products p ON di.product_id=p.id JOIN locations l ON di.location_id=l.id WHERE di.delivery_id=?`).all(req.params.id);
    res.json({ success: true, data: { ...delivery, items } });
  } catch (err) { next(err); }
};

const update = (req, res, next) => {
  try {
    const d = db.prepare(`SELECT * FROM deliveries WHERE id=?`).get(req.params.id);
    if (!d) return res.status(404).json({ success: false, error: 'Not found' });
    if (['done','canceled'].includes(d.status)) return res.status(400).json({ success: false, error: 'Cannot edit completed delivery' });
    const { customer, reference, notes, scheduled_date, status, items } = req.body;
    db.prepare(`UPDATE deliveries SET customer=COALESCE(?,customer), reference=COALESCE(?,reference), notes=COALESCE(?,notes), scheduled_date=COALESCE(?,scheduled_date), status=COALESCE(?,status) WHERE id=?`).run(customer, reference, notes, scheduled_date, status, req.params.id);
    if (items) {
      db.prepare(`DELETE FROM delivery_items WHERE delivery_id=?`).run(req.params.id);
      for (const item of items) db.prepare(`INSERT INTO delivery_items (delivery_id, product_id, location_id, quantity) VALUES (?,?,?,?)`).run(req.params.id, item.product_id, item.location_id, item.quantity);
    }
    res.json({ success: true, data: db.prepare(`SELECT * FROM deliveries WHERE id=?`).get(req.params.id) });
  } catch (err) { next(err); }
};

const validate = (req, res, next) => {
  try {
    const delivery = db.prepare(`SELECT * FROM deliveries WHERE id=?`).get(req.params.id);
    if (!delivery) return res.status(404).json({ success: false, error: 'Not found' });
    if (delivery.status === 'done') return res.status(400).json({ success: false, error: 'Already validated' });
    if (delivery.status === 'canceled') return res.status(400).json({ success: false, error: 'Cannot validate canceled delivery' });
    const items = db.prepare(`SELECT * FROM delivery_items WHERE delivery_id=?`).all(delivery.id);
    if (!items.length) return res.status(400).json({ success: false, error: 'No items' });
    db.transaction(() => {
      for (const item of items) {
        stockOut(item.product_id, item.location_id, item.quantity);
        appendLedger({ productId: item.product_id, type: 'delivery', fromLocationId: item.location_id, qtyChange: -item.quantity, referenceType: 'delivery', referenceId: delivery.id, createdBy: req.user.id });
      }
      db.prepare(`UPDATE deliveries SET status='done', validated_at=CURRENT_TIMESTAMP WHERE id=?`).run(delivery.id);
    })();
    res.json({ success: true, message: `Delivery validated. Stock updated.` });
  } catch (err) { next(err); }
};

const cancel = (req, res, next) => {
  try {
    const d = db.prepare(`SELECT * FROM deliveries WHERE id=?`).get(req.params.id);
    if (!d) return res.status(404).json({ success: false, error: 'Not found' });
    if (d.status === 'done') return res.status(400).json({ success: false, error: 'Cannot cancel completed delivery' });
    db.prepare(`UPDATE deliveries SET status='canceled' WHERE id=?`).run(req.params.id);
    res.json({ success: true, message: 'Delivery canceled.' });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, validate, cancel };
