const db = require('../db/database');

const list = (req, res, next) => {
  try {
    const { product_id, type, from, to, location_id, page = 1, limit = 50 } = req.query;
    let query = `
      SELECT sm.*, p.name as product_name, p.sku,
        fl.name as from_location_name, tl.name as to_location_name,
        u.name as created_by_name
      FROM stock_movements sm
      JOIN products p ON sm.product_id=p.id
      LEFT JOIN locations fl ON sm.from_location_id=fl.id
      LEFT JOIN locations tl ON sm.to_location_id=tl.id
      LEFT JOIN users u ON sm.created_by=u.id
      WHERE 1=1
    `;
    const params = [];
    if (product_id) { query += ` AND sm.product_id=?`; params.push(product_id); }
    if (type) { query += ` AND sm.type=?`; params.push(type); }
    if (from) { query += ` AND sm.created_at>=?`; params.push(from); }
    if (to) { query += ` AND sm.created_at<=?`; params.push(to + ' 23:59:59'); }
    if (location_id) { query += ` AND (sm.from_location_id=? OR sm.to_location_id=?)`; params.push(location_id, location_id); }
    query += ` ORDER BY sm.created_at DESC`;
    const rows = db.prepare(query).all(...params);
    res.json({ success: true, data: rows.slice((page - 1) * limit, page * limit), pagination: { page: parseInt(page), limit: parseInt(limit), total: rows.length } });
  } catch (err) { next(err); }
};

module.exports = { list };
