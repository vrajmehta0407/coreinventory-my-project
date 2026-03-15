"""
Smart reorder recommendations based on predicted demand,
safety stock formula, and current inventory levels.
"""
import math
import numpy as np
from database import get_connection


LEAD_TIME_DAYS = 7          # default assumed lead time
Z_SCORE_95 = 1.645          # 95% service level


def _get_daily_demand_stats(product_id: int, lookback_days: int = 90):
    """Return (avg_daily_demand, std_daily_demand) over recent period."""
    conn = get_connection()
    rows = conn.execute("""
        SELECT DATE(created_at) as day, SUM(ABS(qty_change)) as qty
        FROM stock_movements
        WHERE product_id = ?
          AND type IN ('delivery','adjustment')
          AND qty_change < 0
          AND created_at >= DATE('now', ?)
        GROUP BY DATE(created_at)
    """, (product_id, f"-{lookback_days} days")).fetchall()
    conn.close()

    if not rows:
        return 0.0, 0.0

    qtys = [r["qty"] for r in rows]
    avg = float(np.mean(qtys))
    std = float(np.std(qtys)) if len(qtys) > 1 else avg * 0.2
    return avg, std


def _get_current_stock(product_id: int) -> int:
    conn = get_connection()
    row = conn.execute("""
        SELECT COALESCE(SUM(quantity), 0) as total
        FROM product_stock WHERE product_id = ?
    """, (product_id,)).fetchone()
    conn.close()
    return int(row["total"]) if row else 0


def get_reorder_suggestions() -> list:
    conn = get_connection()
    products = conn.execute("SELECT id, name, sku, min_stock_level FROM products").fetchall()
    conn.close()

    suggestions = []
    for p in products:
        pid = p["id"]
        avg_demand, std_demand = _get_daily_demand_stats(pid)
        current_stock = _get_current_stock(pid)

        predicted_30d = round(avg_demand * 30, 1)
        safety_stock = math.ceil(Z_SCORE_95 * std_demand * math.sqrt(LEAD_TIME_DAYS))
        safety_stock = max(safety_stock, p["min_stock_level"])

        reorder_point = math.ceil(avg_demand * LEAD_TIME_DAYS) + safety_stock
        suggested_qty = max(0, math.ceil(predicted_30d + safety_stock - current_stock))

        days_until_stockout = (
            round(current_stock / avg_demand, 1) if avg_demand > 0 else 999
        )

        if days_until_stockout < 3:
            urgency = "critical"
        elif days_until_stockout < 7:
            urgency = "high"
        elif days_until_stockout < 14:
            urgency = "medium"
        else:
            urgency = "low"

        if suggested_qty > 0 or urgency in ("critical", "high"):
            suggestions.append({
                "product_id": pid,
                "product_name": p["name"],
                "sku": p["sku"],
                "current_stock": current_stock,
                "avg_daily_demand": round(avg_demand, 2),
                "predicted_demand_30d": predicted_30d,
                "safety_stock": safety_stock,
                "reorder_point": reorder_point,
                "suggested_reorder_qty": suggested_qty,
                "lead_time_days": LEAD_TIME_DAYS,
                "days_until_stockout": days_until_stockout,
                "urgency": urgency
            })

    suggestions.sort(key=lambda x: {"critical": 0, "high": 1, "medium": 2, "low": 3}[x["urgency"]])
    return suggestions
