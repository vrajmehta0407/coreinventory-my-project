"""Dead stock detection — products with no movement for N days."""
from datetime import datetime
from database import get_connection


def get_dead_stock(threshold_days: int = 90) -> list:
    conn = get_connection()

    products = conn.execute("""
        SELECT p.id, p.name, p.sku, p.unit_of_measure,
               COALESCE(SUM(ps.quantity), 0) as current_stock,
               MAX(sm.created_at) as last_movement_at
        FROM products p
        LEFT JOIN product_stock ps ON p.id = ps.product_id
        LEFT JOIN stock_movements sm ON p.id = sm.product_id
        GROUP BY p.id
        HAVING current_stock > 0
    """).fetchall()

    conn.close()

    now = datetime.now()
    results = []
    for p in products:
        last_mv = p["last_movement_at"]

        if last_mv is None:
            days_dormant = 999
        else:
            try:
                last_dt = datetime.fromisoformat(last_mv.replace("Z", ""))
                days_dormant = (now - last_dt).days
            except Exception:
                days_dormant = 999

        if days_dormant >= threshold_days:
            # Rough holding cost estimate: $0.10 per unit per day (user can configure)
            holding_cost_estimate = round(p["current_stock"] * 0.10 * days_dormant, 2)

            results.append({
                "product_id": p["id"],
                "product_name": p["name"],
                "sku": p["sku"],
                "unit_of_measure": p["unit_of_measure"],
                "current_stock": p["current_stock"],
                "last_movement_at": last_mv,
                "days_dormant": days_dormant,
                "estimated_holding_cost": holding_cost_estimate,
                "classification": "dead_stock" if days_dormant >= 90 else "slow_moving"
            })

    results.sort(key=lambda x: -x["days_dormant"])
    return results
