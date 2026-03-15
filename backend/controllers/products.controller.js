const db = require('../db/database');

const list = (req, res, next) => {
  try {
    const { search, category_id, status, page = 1, limit = 20 } = req.query;
    let query = `
      SELECT p.*, c.name as category_name,
        COALESCE(SUM(ps.quantity),0) as total_quantity
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN product_stock ps ON p.id = ps.product_id
      WHERE 1=1
    `;
    const params = [];
    if (search) { query += ` AND (p.name LIKE ? OR p.sku LIKE ?)`; params.push(`%${search}%`, `%${search}%`); }
    if (category_id) { query += ` AND p.category_id = ?`; params.push(category_id); }
    query += ` GROUP BY p.id ORDER BY p.name`;

    let rows = db.prepare(query).all(...params);
    rows = rows.map(r => ({
      ...r,
      category: r.category_name ? { id: r.category_id, name: r.category_name } : null,
      stock_status: r.total_quantity === 0 ? 'out_of_stock' : r.total_quantity <= r.min_stock_level ? 'low_stock' : 'in_stock'
    }));
    if (status) rows = rows.filter(r => r.stock_status === status);

    const total = rows.length;
    const offset = (page - 1) * limit;
    const data = rows.slice(offset, offset + parseInt(limit));
    res.json({ success: true, data, pagination: { page: parseInt(page), limit: parseInt(limit), total, totalPages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
};

const create = (req, res, next) => {
  try {
    const { name, sku, category_id, unit_of_measure = 'pcs', min_stock_level = 10 } = req.body;
    if (!name || !sku) return res.status(400).json({ success: false, error: 'Name and SKU required' });
    const r = db.prepare(`INSERT INTO products (name, sku, category_id, unit_of_measure, min_stock_level) VALUES (?,?,?,?,?)`).run(name, sku.toUpperCase(), category_id || null, unit_of_measure, min_stock_level);
    const product = db.prepare(`SELECT * FROM products WHERE id = ?`).get(r.lastInsertRowid);
    res.status(201).json({ success: true, data: product });
  } catch (err) { next(err); }
};

const getOne = (req, res, next) => {
  try {
    const product = db.prepare(`SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?`).get(req.params.id);
    if (!product) return res.status(404).json({ success: false, error: 'Product not found' });
    const stock = db.prepare(`SELECT ps.*, l.name as location_name, w.name as warehouse_name FROM product_stock ps JOIN locations l ON ps.location_id = l.id JOIN warehouses w ON l.warehouse_id = w.id WHERE ps.product_id = ?`).all(req.params.id);
    res.json({ success: true, data: { ...product, stock } });
  } catch (err) { next(err); }
};

const update = (req, res, next) => {
  try {
    const { name, sku, category_id, unit_of_measure, min_stock_level } = req.body;
    db.prepare(`UPDATE products SET name=COALESCE(?,name), sku=COALESCE(?,sku), category_id=COALESCE(?,category_id), unit_of_measure=COALESCE(?,unit_of_measure), min_stock_level=COALESCE(?,min_stock_level) WHERE id=?`)
      .run(name, sku?.toUpperCase(), category_id, unit_of_measure, min_stock_level, req.params.id);
    const product = db.prepare(`SELECT * FROM products WHERE id = ?`).get(req.params.id);
    if (!product) return res.status(404).json({ success: false, error: 'Product not found' });
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
};

const remove = (req, res, next) => {
  try {
    const r = db.prepare(`DELETE FROM products WHERE id = ?`).run(req.params.id);
    if (!r.changes) return res.status(404).json({ success: false, error: 'Product not found' });
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) { next(err); }
};

const getStock = (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT ps.*, l.name as location_name, w.name as warehouse FROM product_stock ps JOIN locations l ON ps.location_id = l.id JOIN warehouses w ON l.warehouse_id = w.id WHERE ps.product_id = ?`).all(req.params.id);
    const total = rows.reduce((s, r) => s + r.quantity, 0);
    res.json({ success: true, data: { product_id: parseInt(req.params.id), total_quantity: total, by_location: rows } });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, remove, getStock };
