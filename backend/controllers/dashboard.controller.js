const db = require('../db/database');

const kpis = (req, res, next) => {
  try {
    const total_products = db.prepare(`SELECT COUNT(*) as c FROM products`).get().c;
    const stocks = db.prepare(`SELECT p.id, p.min_stock_level, COALESCE(SUM(ps.quantity),0) as qty FROM products p LEFT JOIN product_stock ps ON p.id=ps.product_id GROUP BY p.id`).all();
    const low_stock_count = stocks.filter(s => s.qty > 0 && s.qty <= s.min_stock_level).length;
    const out_of_stock_count = stocks.filter(s => s.qty === 0).length;
    const pending_receipts = db.prepare(`SELECT COUNT(*) as c FROM receipts WHERE status IN ('draft','waiting','ready')`).get().c;
    const pending_deliveries = db.prepare(`SELECT COUNT(*) as c FROM deliveries WHERE status IN ('draft','waiting','ready')`).get().c;
    const scheduled_transfers = db.prepare(`SELECT COUNT(*) as c FROM transfers WHERE status IN ('draft','waiting','ready')`).get().c;
    res.json({ success: true, data: { total_products, low_stock_count, out_of_stock_count, pending_receipts, pending_deliveries, scheduled_transfers } });
  } catch (err) { next(err); }
};

const alerts = (req, res, next) => {
  try {
    const stocks = db.prepare(`SELECT p.id, p.name, p.sku, p.min_stock_level, p.unit_of_measure, COALESCE(SUM(ps.quantity),0) as total_quantity FROM products p LEFT JOIN product_stock ps ON p.id=ps.product_id GROUP BY p.id HAVING total_quantity <= p.min_stock_level ORDER BY total_quantity ASC`).all();
    res.json({ success: true, data: stocks });
  } catch (err) { next(err); }
};

const recentOps = (req, res, next) => {
  try {
    const receipts = db.prepare(`SELECT 'receipt' as type, id, supplier as description, status, created_at FROM receipts ORDER BY created_at DESC LIMIT 5`).all();
    const deliveries = db.prepare(`SELECT 'delivery' as type, id, customer as description, status, created_at FROM deliveries ORDER BY created_at DESC LIMIT 5`).all();
    const transfers = db.prepare(`SELECT 'transfer' as type, id, 'Internal Transfer' as description, status, created_at FROM transfers ORDER BY created_at DESC LIMIT 5`).all();
    const all = [...receipts, ...deliveries, ...transfers].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10);
    res.json({ success: true, data: all });
  } catch (err) { next(err); }
};

module.exports = { kpis, alerts, recentOps };
