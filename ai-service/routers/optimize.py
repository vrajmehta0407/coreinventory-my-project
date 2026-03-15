"""
Inventory optimization using Economic Order Quantity (EOQ) model.
Recommends optimal stock levels to minimize holding + ordering costs.
"""
import math
from database import get_connection

HOLDING_COST_RATE = 0.25    # 25% of unit cost annually (default)
ORDERING_COST = 50.0        # $50 per order placed (default)
UNIT_COST_DEFAULT = 10.0    # fallback if no price data


def get_optimization_recommendations() -> list:
    conn = get_connection()

    products = conn.execute("""
        SELECT p.id, p.name, p.sku, p.min_stock_level, p.unit_of_measure,
               COALESCE(SUM(ps.quantity), 0) as current_stock
        FROM products p
        LEFT JOIN product_stock ps ON p.id = ps.product_id
        GROUP BY p.id
    """).fetchall()

    results = []
    for p in products:
        pid = p["id"]

        # Annual demand from last 365 days of deliveries
        row = conn.execute("""
            SELECT SUM(ABS(qty_change)) as annual_demand
            FROM stock_movements
            WHERE product_id = ? AND type = 'delivery'
              AND created_at >= DATE('now', '-365 days')
        """, (pid,)).fetchone()

        annual_demand = float(row["annual_demand"] or 0)
        if annual_demand <= 0:
            continue

        # EOQ formula: sqrt(2 * D * S / H)
        unit_cost = UNIT_COST_DEFAULT
        holding_cost_per_unit = unit_cost * HOLDING_COST_RATE
        eoq = math.sqrt((2 * annual_demand * ORDERING_COST) / holding_cost_per_unit)
        eoq = max(1, round(eoq))

        daily_demand = annual_demand / 365
        # Recommended min = safety stock (1 week buffer)
        recommended_min = math.ceil(daily_demand * 7)
        # Recommended max = EOQ + min
        recommended_max = eoq + recommended_min

        current = p["current_stock"]
        if current > recommended_max:
            status = "overstocked"
        elif current < recommended_min:
            status = "understocked"
        else:
            status = "optimal"

        results.append({
            "product_id": pid,
            "product_name": p["name"],
            "sku": p["sku"],
            "current_stock": current,
            "annual_demand": round(annual_demand, 0),
            "economic_order_qty": eoq,
            "recommended_min_stock": recommended_min,
            "recommended_max_stock": recommended_max,
            "current_min_stock": p["min_stock_level"],
            "stock_status": status,
            "unit_of_measure": p["unit_of_measure"]
        })

    conn.close()
    results.sort(key=lambda x: {"understocked": 0, "overstocked": 1, "optimal": 2}[x["stock_status"]])
    return results
