const db = require('../db/database');

const listWarehouses = (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT * FROM warehouses ORDER BY name`).all();
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};
const createWarehouse = (req, res, next) => {
  try {
    const { name, address } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'Name required' });
    const r = db.prepare(`INSERT INTO warehouses (name, address) VALUES (?, ?)`).run(name, address || null);
    res.status(201).json({ success: true, data: db.prepare(`SELECT * FROM warehouses WHERE id = ?`).get(r.lastInsertRowid) });
  } catch (err) { next(err); }
};
const updateWarehouse = (req, res, next) => {
  try {
    const { name, address } = req.body;
    db.prepare(`UPDATE warehouses SET name=COALESCE(?,name), address=COALESCE(?,address) WHERE id=?`).run(name, address, req.params.id);
    res.json({ success: true, data: db.prepare(`SELECT * FROM warehouses WHERE id = ?`).get(req.params.id) });
  } catch (err) { next(err); }
};
const deleteWarehouse = (req, res, next) => {
  try {
    const r = db.prepare(`DELETE FROM warehouses WHERE id = ?`).run(req.params.id);
    if (!r.changes) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, message: 'Warehouse deleted' });
  } catch (err) { next(err); }
};
const getLocations = (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT * FROM locations WHERE warehouse_id = ? ORDER BY name`).all(req.params.id);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

module.exports = { listWarehouses, createWarehouse, updateWarehouse, deleteWarehouse, getLocations };
