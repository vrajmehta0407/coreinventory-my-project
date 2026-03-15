const db = require('../db/database');
const { stockIn, stockOut } = require('../utils/stock');
const { appendLedger } = require('../utils/ledger');

const list = (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let query = `SELECT t.*, fl.name as from_location_name, tl.name as to_location_name, u.name as created_by_name FROM transfers t LEFT JOIN locations fl ON t.from_location_id=fl.id LEFT JOIN locations tl ON t.to_location_id=tl.id LEFT JOIN users u ON t.created_by=u.id WHERE 1=1`;
    const params = [];
    if (status) { query += ` AND t.status=?`; params.push(status); }
    query += ` ORDER BY t.created_at DESC`;
    const rows = db.prepare(query).all(...params);
    res.json({ success: true, data: rows.slice((page - 1) * limit, page * limit), pagination: { page: parseInt(page), total: rows.length } });
  } catch (err) { next(err); }
};

const create = (req, res, next) => {
  try {
    const { from_location_id, to_location_id, notes, scheduled_date, items = [] } = req.body;
    if (!from_location_id || !to_location_id) return res.status(400).json({ success: false, error: 'From and to locations required' });
    if (from_location_id === to_location_id) return res.status(400).json({ success: false, error: 'Source and destination must differ' });
    if (!items.length) return res.status(400).json({ success: false, error: 'At least one item required' });
    const r = db.prepare(`INSERT INTO transfers (from_location_id, to_location_id, notes, scheduled_date, created_by) VALUES (?,?,?,?,?)`).run(from_location_id, to_location_id, notes || null, scheduled_date || null, req.user.id);
    for (const item of items) db.prepare(`INSERT INTO transfer_items (transfer_id, product_id, quantity) VALUES (?,?,?)`).run(r.lastInsertRowid, item.product_id, item.quantity);
    res.status(201).json({ success: true, data: db.prepare(`SELECT * FROM transfers WHERE id=?`).get(r.lastInsertRowid) });
  } catch (err) { next(err); }
};

const getOne = (req, res, next) => {
  try {
    const t = db.prepare(`SELECT t.*, fl.name as from_location_name, tl.name as to_location_name, u.name as created_by_name FROM transfers t LEFT JOIN locations fl ON t.from_location_id=fl.id LEFT JOIN locations tl ON t.to_location_id=tl.id LEFT JOIN users u ON t.created_by=u.id WHERE t.id=?`).get(req.params.id);
    if (!t) return res.status(404).json({ success: false, error: 'Not found' });
    const items = db.prepare(`SELECT ti.*, p.name as product_name, p.sku, p.unit_of_measure FROM transfer_items ti JOIN products p ON ti.product_id=p.id WHERE ti.transfer_id=?`).all(req.params.id);
    res.json({ success: true, data: { ...t, items } });
  } catch (err) { next(err); }
};

const update = (req, res, next) => {
  try {
    const t = db.prepare(`SELECT * FROM transfers WHERE id=?`).get(req.params.id);
    if (!t) return res.status(404).json({ success: false, error: 'Not found' });
    if (['done','canceled'].includes(t.status)) return res.status(400).json({ success: false, error: 'Cannot edit completed transfer' });
    const { notes, scheduled_date, status, items } = req.body;
    db.prepare(`UPDATE transfers SET notes=COALESCE(?,notes), scheduled_date=COALESCE(?,scheduled_date), status=COALESCE(?,status) WHERE id=?`).run(notes, scheduled_date, status, req.params.id);
    if (items) {
      db.prepare(`DELETE FROM transfer_items WHERE transfer_id=?`).run(req.params.id);
      for (const item of items) db.prepare(`INSERT INTO transfer_items (transfer_id, product_id, quantity) VALUES (?,?,?)`).run(req.params.id, item.product_id, item.quantity);
    }
    res.json({ success: true, data: db.prepare(`SELECT * FROM transfers WHERE id=?`).get(req.params.id) });
  } catch (err) { next(err); }
};

const validate = (req, res, next) => {
  try {
    const t = db.prepare(`SELECT * FROM transfers WHERE id=?`).get(req.params.id);
    if (!t) return res.status(404).json({ success: false, error: 'Not found' });
    if (t.status === 'done') return res.status(400).json({ success: false, error: 'Already validated' });
    if (t.status === 'canceled') return res.status(400).json({ success: false, error: 'Cannot validate canceled transfer' });
    const items = db.prepare(`SELECT * FROM transfer_items WHERE transfer_id=?`).all(t.id);
    if (!items.length) return res.status(400).json({ success: false, error: 'No items' });
    db.transaction(() => {
      for (const item of items) {
        stockOut(item.product_id, t.from_location_id, item.quantity);
        stockIn(item.product_id, t.to_location_id, item.quantity);
        appendLedger({ productId: item.product_id, type: 'transfer', fromLocationId: t.from_location_id, toLocationId: t.to_location_id, qtyChange: -item.quantity, referenceType: 'transfer', referenceId: t.id, createdBy: req.user.id });
      }
      db.prepare(`UPDATE transfers SET status='done', validated_at=CURRENT_TIMESTAMP WHERE id=?`).run(t.id);
    })();
    res.json({ success: true, message: 'Transfer validated.' });
  } catch (err) { next(err); }
};

const cancel = (req, res, next) => {
  try {
    const t = db.prepare(`SELECT * FROM transfers WHERE id=?`).get(req.params.id);
    if (!t) return res.status(404).json({ success: false, error: 'Not found' });
    if (t.status === 'done') return res.status(400).json({ success: false, error: 'Cannot cancel completed transfer' });
    db.prepare(`UPDATE transfers SET status='canceled' WHERE id=?`).run(req.params.id);
    res.json({ success: true, message: 'Transfer canceled.' });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, validate, cancel };
