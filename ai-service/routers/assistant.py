"""
Natural language AI assistant — rule-based intent parser.
No external LLM required; maps query patterns to structured DB queries.
"""
import re
from database import get_connection
from routers.low_stock import get_low_stock_predictions
from routers.reorder import get_reorder_suggestions
from routers.insights import get_insights
from routers.dead_stock import get_dead_stock
from routers.anomaly import detect_anomalies


def _query_product_stock(product_name: str) -> dict:
    conn = get_connection()
    rows = conn.execute("""
        SELECT p.name, p.sku, w.name as warehouse_name, l.name as location_name,
               COALESCE(ps.quantity, 0) as quantity
        FROM products p
        LEFT JOIN product_stock ps ON p.id = ps.product_id
        LEFT JOIN locations l ON ps.location_id = l.id
        LEFT JOIN warehouses w ON l.warehouse_id = w.id
        WHERE LOWER(p.name) LIKE ?
    """, (f"%{product_name.lower()}%",)).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def _query_warehouse_stock(warehouse_name: str) -> dict:
    conn = get_connection()
    rows = conn.execute("""
        SELECT p.name as product_name, p.sku,
               COALESCE(SUM(ps.quantity), 0) as total_quantity
        FROM product_stock ps
        JOIN products p ON ps.product_id = p.id
        JOIN locations l ON ps.location_id = l.id
        JOIN warehouses w ON l.warehouse_id = w.id
        WHERE LOWER(w.name) LIKE ?
        GROUP BY p.id
        ORDER BY total_quantity DESC
    """, (f"%{warehouse_name.lower()}%",)).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def parse_and_answer(query: str) -> dict:
    q = query.lower().strip()

    # Intent: run out / low stock / stockout
    if any(kw in q for kw in ["run out", "stock out", "stockout", "out of stock", "going to run", "empty"]):
        data = get_low_stock_predictions(threshold_days=7)
        if not data:
            return {"answer": "No products are predicted to run out of stock in the next 7 days. Inventory levels look healthy!", "data": []}
        names = ", ".join([f"{p['product_name']} (~{p['days_until_stockout']}d)" for p in data[:5]])
        return {"answer": f"⚠️ {len(data)} product(s) at risk of stockout in the next 7 days: {names}.", "data": data}

    # Intent: fastest selling / top movers
    if any(kw in q for kw in ["fastest selling", "top seller", "best selling", "most sold", "fastest moving", "top mover"]):
        insights = get_insights()
        data = insights.get("top_movers", [])
        if not data:
            return {"answer": "No sales data available for the past 30 days.", "data": []}
        names = ", ".join([p["product_name"] for p in data[:5]])
        return {"answer": f"🚀 Fastest selling products (last 30 days): {names}.", "data": data}

    # Intent: reorder / should I order
    if any(kw in q for kw in ["reorder", "should i order", "order more", "buy more", "replenish"]):
        data = get_reorder_suggestions()
        urgent = [r for r in data if r["urgency"] in ("critical", "high")]
        if not urgent:
            return {"answer": "No immediate reorders needed. All products have sufficient stock.", "data": data}
        names = ", ".join([f"{r['product_name']} (qty: {r['suggested_reorder_qty']})" for r in urgent[:5]])
        return {"answer": f"📦 {len(urgent)} product(s) need urgent reordering: {names}.", "data": urgent}

    # Intent: dead stock / not moving / dormant
    if any(kw in q for kw in ["dead stock", "not moving", "dormant", "obsolete", "slow moving", "no movement"]):
        data = get_dead_stock(threshold_days=60)
        if not data:
            return {"answer": "No dead stock detected. All products have had recent movements.", "data": []}
        names = ", ".join([p["product_name"] for p in data[:5]])
        return {"answer": f"💤 {len(data)} product(s) flagged as dead/slow stock (60+ days): {names}.", "data": data}

    # Intent: anomaly / suspicious / unusual
    if any(kw in q for kw in ["anomaly", "suspicious", "unusual", "strange", "weird movement", "alert"]):
        data = detect_anomalies(days_back=7)
        if not data:
            return {"answer": "No unusual stock movements detected in the past 7 days.", "data": []}
        return {"answer": f"🚨 {len(data)} anomalous movement(s) detected in the past 7 days.", "data": data}

    # Intent: growing products
    if any(kw in q for kw in ["growing", "increasing", "trending up", "demand increase"]):
        insights = get_insights()
        data = insights.get("fastest_growing", [])
        if not data:
            return {"answer": "No significant growth trends detected in the past 30 days.", "data": []}
        names = ", ".join([f"{p['product_name']} (+{p['growth_pct']}%)" for p in data[:5]])
        return {"answer": f"📈 Fastest growing products: {names}.", "data": data}

    # Intent: how many [product] in [warehouse]
    wh_match = re.search(r"how many (.+?) (?:in|at) (?:warehouse\s)?(.+?)[\?]?$", q)
    if wh_match:
        product_kw = wh_match.group(1).strip()
        wh_kw = wh_match.group(2).strip()
        rows = _query_product_stock(product_kw)
        if wh_kw != "all":
            rows = [r for r in rows if wh_kw in (r.get("warehouse_name") or "").lower()]
        if not rows:
            return {"answer": f"I couldn't find stock information for '{product_kw}' in '{wh_kw}'.", "data": []}
        total = sum(r["quantity"] for r in rows)
        return {"answer": f"There are {total} unit(s) of '{product_kw}' in warehouse '{wh_kw}'.", "data": rows}

    # Intent: stock of a product
    product_match = re.search(r"(?:stock|inventory|quantity|how many)\s+(?:of\s+)?(.+?)[\?]?$", q)
    if product_match:
        product_kw = product_match.group(1).strip()
        rows = _query_product_stock(product_kw)
        if not rows:
            return {"answer": f"No stock data found for '{product_kw}'.", "data": []}
        total = sum(r["quantity"] for r in rows)
        return {"answer": f"Total stock of '{product_kw}': {total} units across all locations.", "data": rows}

    # Intent: warehouse stock
    wh_only_match = re.search(r"(?:in|at)\s+(?:warehouse\s+)?(.+?)[\?]?$", q)
    if wh_only_match:
        wh_kw = wh_only_match.group(1).strip()
        rows = _query_warehouse_stock(wh_kw)
        if rows:
            return {"answer": f"Found {len(rows)} product(s) in warehouse '{wh_kw}'.", "data": rows}

    # Fallback
    return {
        "answer": "I'm not sure how to answer that. Try asking about: 'low stock', 'reorder', 'dead stock', 'anomalies', 'fastest selling', or 'how many [product] in [warehouse]'.",
        "data": [],
        "suggestions": [
            "Which products will run out this week?",
            "What should I reorder?",
            "Show me the fastest selling products",
            "Are there any anomalies?",
            "Which products are dead stock?"
        ]
    }
