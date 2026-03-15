const db = require('../db/database');

const list = (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT * FROM categories ORDER BY name`).all();
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const create = (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'Name required' });
    const r = db.prepare(`INSERT INTO categories (name, description) VALUES (?, ?)`).run(name, description || null);
    res.status(201).json({ success: true, data: db.prepare(`SELECT * FROM categories WHERE id = ?`).get(r.lastInsertRowid) });
  } catch (err) { next(err); }
};

const update = (req, res, next) => {
  try {
    const { name, description } = req.body;
    db.prepare(`UPDATE categories SET name=COALESCE(?,name), description=COALESCE(?,description) WHERE id=?`).run(name, description, req.params.id);
    res.json({ success: true, data: db.prepare(`SELECT * FROM categories WHERE id = ?`).get(req.params.id) });
  } catch (err) { next(err); }
};

const remove = (req, res, next) => {
  try {
    const r = db.prepare(`DELETE FROM categories WHERE id = ?`).run(req.params.id);
    if (!r.changes) return res.status(404).json({ success: false, error: 'Category not found' });
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) { next(err); }
};

module.exports = { list, create, update, remove };
