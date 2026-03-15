"""
Anomaly detection using Z-score analysis on stock movements.
Flags: large withdrawals, suspicious adjustments, abnormal transfers.
"""
import numpy as np
from datetime import datetime
from database import get_connection


ZSCORE_THRESHOLD = 2.5
LOOKBACK_DAYS = 90


def _compute_product_movement_stats(conn, product_id: int, movement_type: str):
    rows = conn.execute("""
        SELECT ABS(qty_change) as qty
        FROM stock_movements
        WHERE product_id = ? AND type = ?
          AND created_at >= DATE('now', ?)
    """, (product_id, movement_type, f"-{LOOKBACK_DAYS} days")).fetchall()

    if len(rows) < 3:
        return None, None

    qtys = [r["qty"] for r in rows]
    return float(np.mean(qtys)), float(np.std(qtys))


def detect_anomalies(days_back: int = 30) -> list:
    conn = get_connection()

    movements = conn.execute("""
        SELECT sm.id, sm.product_id, sm.type, sm.qty_change,
               sm.from_location_id, sm.to_location_id, sm.created_at,
               p.name as product_name, p.sku
        FROM stock_movements sm
        JOIN products p ON sm.product_id = p.id
        WHERE sm.created_at >= DATE('now', ?)
        ORDER BY sm.created_at DESC
    """, (f"-{days_back} days",)).fetchall()

    anomalies = []

    for mv in movements:
        pid = mv["product_id"]
        qty = abs(mv["qty_change"])
        mtype = mv["type"]

        mean, std = _compute_product_movement_stats(conn, pid, mtype)
        if mean is None or std is None or std == 0:
            continue

        z_score = (qty - mean) / std

        if z_score < ZSCORE_THRESHOLD:
            continue

        if mtype == "delivery" and mv["qty_change"] < 0:
            anomaly_type = "large_withdrawal"
            desc = f"Withdrawal of {qty} units is {z_score:.1f}σ above mean ({mean:.0f})"
        elif mtype == "adjustment":
            anomaly_type = "suspicious_adjustment"
            desc = f"Adjustment of {qty} units is {z_score:.1f}σ above mean ({mean:.0f})"
        elif mtype == "transfer":
            anomaly_type = "abnormal_transfer"
            desc = f"Transfer of {qty} units is {z_score:.1f}σ above mean ({mean:.0f})"
        else:
            anomaly_type = "unusual_movement"
            desc = f"Movement of {qty} units is {z_score:.1f}σ above mean ({mean:.0f})"

        if z_score >= 4.0:
            severity = "critical"
        elif z_score >= 3.5:
            severity = "high"
        elif z_score >= 3.0:
            severity = "medium"
        else:
            severity = "low"

        anomalies.append({
            "movement_id": mv["id"],
            "product_id": pid,
            "product_name": mv["product_name"],
            "sku": mv["sku"],
            "anomaly_type": anomaly_type,
            "movement_type": mtype,
            "qty_change": mv["qty_change"],
            "z_score": round(z_score, 2),
            "severity": severity,
            "description": desc,
            "detected_at": mv["created_at"]
        })

    conn.close()
    anomalies.sort(key=lambda x: {"critical": 0, "high": 1, "medium": 2, "low": 3}[x["severity"]])
    return anomalies
