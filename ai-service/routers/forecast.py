"""
Demand forecasting using ARIMA (statsmodels).
Generates 7, 14, and 30-day demand forecasts per product.
"""
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings("ignore")

from database import get_connection


def _get_daily_demand(product_id: int) -> pd.Series:
    """Return daily outbound quantity (deliveries) for a product as a time series."""
    conn = get_connection()
    rows = conn.execute("""
        SELECT DATE(created_at) as day, SUM(ABS(qty_change)) as qty
        FROM stock_movements
        WHERE product_id = ? AND type IN ('delivery', 'adjustment') AND qty_change < 0
        GROUP BY DATE(created_at)
        ORDER BY day ASC
    """, (product_id,)).fetchall()
    conn.close()

    if not rows:
        return pd.Series(dtype=float)

    # Parse date-string keys to pd.Timestamp so DatetimeIndex reindex works correctly
    data = {pd.Timestamp(r["day"]): float(r["qty"]) for r in rows}
    start = min(data.keys())
    end   = max(data.keys())
    idx   = pd.date_range(start=start, end=end, freq="D")
    series = pd.Series(data, dtype=float).reindex(idx, fill_value=0.0)
    series.index = pd.DatetimeIndex(series.index, freq="D")
    return series


def _arima_forecast(series: pd.Series, steps: int):
    """Fit ARIMA and return forecast with confidence interval."""
    from statsmodels.tsa.arima.model import ARIMA

    if len(series) < 7:
        avg = float(series.mean()) if len(series) > 0 else 0.0
        dates = [(datetime.now() + timedelta(days=i+1)).strftime("%Y-%m-%d") for i in range(steps)]
        return [{"date": d, "predicted_qty": round(avg, 2), "low": max(0, round(avg * 0.7, 2)), "high": round(avg * 1.3, 2)} for d in dates]

    try:
        model = ARIMA(series, order=(1, 1, 1))
        fit = model.fit()
        forecast = fit.get_forecast(steps=steps)
        pred = forecast.predicted_mean
        ci = forecast.conf_int(alpha=0.05)

        results = []
        for i in range(steps):
            date = (datetime.now() + timedelta(days=i+1)).strftime("%Y-%m-%d")
            results.append({
                "date": date,
                "predicted_qty": max(0, round(float(pred.iloc[i]), 2)),
                "low": max(0, round(float(ci.iloc[i, 0]), 2)),
                "high": max(0, round(float(ci.iloc[i, 1]), 2))
            })
        return results
    except Exception:
        avg = float(series.tail(14).mean())
        dates = [(datetime.now() + timedelta(days=i+1)).strftime("%Y-%m-%d") for i in range(steps)]
        return [{"date": d, "predicted_qty": round(avg, 2), "low": max(0, round(avg * 0.7, 2)), "high": round(avg * 1.3, 2)} for d in dates]


def forecast_product(product_id: int, days: int = 7) -> dict:
    """Return forecast for a single product."""
    conn = get_connection()
    product = conn.execute("SELECT id, name, sku FROM products WHERE id = ?", (product_id,)).fetchone()
    conn.close()

    if not product:
        return {"error": "Product not found"}

    series = _get_daily_demand(product_id)
    forecast = _arima_forecast(series, days)

    return {
        "product_id": product_id,
        "product_name": product["name"],
        "sku": product["sku"],
        "horizon_days": days,
        "forecast": forecast,
        "avg_daily_demand": round(float(series.mean()), 2) if len(series) > 0 else 0
    }


def forecast_all_products(days: int = 30) -> list:
    """Return forecasts for all active products."""
    conn = get_connection()
    products = conn.execute("SELECT id FROM products").fetchall()
    conn.close()
    return [forecast_product(p["id"], days) for p in products]
