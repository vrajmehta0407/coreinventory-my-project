"""
AI trend insights: fastest growing, declining, seasonal, warehouse utilization.
"""
from database import get_connection


def get_insights() -> dict:
    conn = get_connection()

    # Top movers — highest outbound volume last 30 days
    top_movers = conn.execute("""
        SELECT p.id, p.name, p.sku,
               SUM(ABS(sm.qty_change)) as total_out_30d
        FROM stock_movements sm
        JOIN products p ON sm.product_id = p.id
        WHERE sm.type = 'delivery'
          AND sm.created_at >= DATE('now', '-30 days')
        GROUP BY p.id
        ORDER BY total_out_30d DESC
        LIMIT 5
    """).fetchall()

    # Compare last 30 vs previous 30 days to find growing/declining
    growth_data = conn.execute("""
        SELECT p.id, p.name, p.sku,
          SUM(CASE WHEN sm.created_at >= DATE('now','-30 days') THEN ABS(sm.qty_change) ELSE 0 END) as recent,
          SUM(CASE WHEN sm.created_at < DATE('now','-30 days') AND sm.created_at >= DATE('now','-60 days') THEN ABS(sm.qty_change) ELSE 0 END) as prev
        FROM stock_movements sm
        JOIN products p ON sm.product_id = p.id
        WHERE sm.type = 'delivery'
          AND sm.created_at >= DATE('now', '-60 days')
        GROUP BY p.id
        HAVING prev > 0
    """).fetchall()

    growing = []
    declining = []
    for row in growth_data:
        if row["prev"] > 0:
            pct = round(((row["recent"] - row["prev"]) / row["prev"]) * 100, 1)
            item = {"product_id": row["id"], "product_name": row["name"], "sku": row["sku"],
                    "recent_30d": row["recent"], "prev_30d": row["prev"], "growth_pct": pct}
            if pct > 10:
                growing.append(item)
            elif pct < -10:
                declining.append(item)

    growing.sort(key=lambda x: -x["growth_pct"])
    declining.sort(key=lambda x: x["growth_pct"])

    # Warehouse utilization
    warehouse_util = conn.execute("""
        SELECT w.id, w.name as warehouse_name,
               COUNT(DISTINCT l.id) as location_count,
               COALESCE(SUM(ps.quantity), 0) as total_stock
        FROM warehouses w
        LEFT JOIN locations l ON l.warehouse_id = w.id
        LEFT JOIN product_stock ps ON ps.location_id = l.id
        GROUP BY w.id
    """).fetchall()

    # Slow movers — no movement in 30 days but have stock
    slow_movers = conn.execute("""
        SELECT p.id, p.name, p.sku,
               COALESCE(SUM(ps.quantity), 0) as current_stock,
               MAX(sm.created_at) as last_movement
        FROM products p
        LEFT JOIN product_stock ps ON p.id = ps.product_id
        LEFT JOIN stock_movements sm ON p.id = sm.product_id
        GROUP BY p.id
        HAVING current_stock > 0 AND (last_movement IS NULL OR last_movement < DATE('now', '-30 days'))
        ORDER BY current_stock DESC
        LIMIT 5
    """).fetchall()

    conn.close()

    return {
        "top_movers": [dict(r) for r in top_movers],
        "fastest_growing": growing[:5],
        "declining_products": declining[:5],
        "slow_movers": [dict(r) for r in slow_movers],
        "warehouse_utilization": [dict(r) for r in warehouse_util]
    }
