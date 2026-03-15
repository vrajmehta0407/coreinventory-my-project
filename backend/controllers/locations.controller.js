const db = require('../db/database');

const list = (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT l.*, w.name as warehouse_name FROM locations l JOIN warehouses w ON l.warehouse_id = w.id ORDER BY w.name, l.name`).all();
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};
const create = (req, res, next) => {
  try {
    const { warehouse_id, name } = req.body;
    if (!warehouse_id || !name) return res.status(400).json({ success: false, error: 'warehouse_id and name required' });
    const r = db.prepare(`INSERT INTO locations (warehouse_id, name) VALUES (?, ?)`).run(warehouse_id, name);
    res.status(201).json({ success: true, data: db.prepare(`SELECT * FROM locations WHERE id = ?`).get(r.lastInsertRowid) });
  } catch (err) { next(err); }
};
const update = (req, res, next) => {
  try {
    const { name } = req.body;
    db.prepare(`UPDATE locations SET name=COALESCE(?,name) WHERE id=?`).run(name, req.params.id);
    res.json({ success: true, data: db.prepare(`SELECT * FROM locations WHERE id = ?`).get(req.params.id) });
  } catch (err) { next(err); }
};
const remove = (req, res, next) => {
  try {
    const r = db.prepare(`DELETE FROM locations WHERE id = ?`).run(req.params.id);
    if (!r.changes) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, message: 'Location deleted' });
  } catch (err) { next(err); }
};

module.exports = { list, create, update, remove };
