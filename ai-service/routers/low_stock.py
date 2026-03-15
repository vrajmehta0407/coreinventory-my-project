"""Low stock prediction — products expected to run out within N days."""
from database import get_connection


def get_low_stock_predictions(threshold_days: int = 7) -> list:
    conn = get_connection()

    # Get all products with current stock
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
        current_stock = p["current_stock"]

        # Average daily outbound demand (last 30 days)
        row = conn.execute("""
            SELECT COUNT(DISTINCT DATE(created_at)) as active_days,
                   SUM(ABS(qty_change)) as total_out
            FROM stock_movements
            WHERE product_id = ?
              AND type IN ('delivery','adjustment')
              AND qty_change < 0
              AND created_at >= DATE('now', '-30 days')
        """, (pid,)).fetchone()

        active_days = row["active_days"] or 1
        total_out = row["total_out"] or 0
        avg_daily = total_out / max(active_days, 1)

        if avg_daily <= 0:
            continue

        days_until_stockout = current_stock / avg_daily

        if days_until_stockout <= threshold_days:
            if days_until_stockout <= 1:
                risk = "critical"
            elif days_until_stockout <= 3:
                risk = "high"
            elif days_until_stockout <= 7:
                risk = "medium"
            else:
                risk = "low"

            results.append({
                "product_id": pid,
                "product_name": p["name"],
                "sku": p["sku"],
                "current_stock": current_stock,
                "unit_of_measure": p["unit_of_measure"],
                "avg_daily_demand": round(avg_daily, 2),
                "days_until_stockout": round(days_until_stockout, 1),
                "estimated_stockout_date": None,
                "risk_level": risk
            })

    conn.close()
    results.sort(key=lambda x: x["days_until_stockout"])

    # Compute estimated stockout dates
    from datetime import datetime, timedelta
    today = datetime.now()
    for item in results:
        item["estimated_stockout_date"] = (
            today + timedelta(days=item["days_until_stockout"])
        ).strftime("%Y-%m-%d")

    return results
