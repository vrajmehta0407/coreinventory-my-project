"""
APScheduler background jobs — refresh AI predictions periodically.
"""
import logging
from apscheduler.schedulers.background import BackgroundScheduler

logger = logging.getLogger(__name__)


def refresh_forecasts():
    try:
        from routers.forecast import forecast_all_products
        result = forecast_all_products(days=30)
        logger.info(f"[Scheduler] Forecasts refreshed for {len(result)} products")
    except Exception as e:
        logger.error(f"[Scheduler] Forecast refresh failed: {e}")


def refresh_reorder():
    try:
        from routers.reorder import get_reorder_suggestions
        result = get_reorder_suggestions()
        logger.info(f"[Scheduler] Reorder suggestions: {len(result)} items")
    except Exception as e:
        logger.error(f"[Scheduler] Reorder refresh failed: {e}")


def refresh_anomalies():
    try:
        from routers.anomaly import detect_anomalies
        result = detect_anomalies(days_back=2)
        logger.info(f"[Scheduler] Anomaly scan found {len(result)} anomalies")
    except Exception as e:
        logger.error(f"[Scheduler] Anomaly detection failed: {e}")


def refresh_dead_stock():
    try:
        from routers.dead_stock import get_dead_stock
        result = get_dead_stock(threshold_days=90)
        logger.info(f"[Scheduler] Dead stock scan: {len(result)} items")
    except Exception as e:
        logger.error(f"[Scheduler] Dead stock scan failed: {e}")


def refresh_insights():
    try:
        from routers.insights import get_insights
        result = get_insights()
        logger.info(f"[Scheduler] Insights refreshed")
    except Exception as e:
        logger.error(f"[Scheduler] Insights refresh failed: {e}")


def start_scheduler() -> BackgroundScheduler:
    scheduler = BackgroundScheduler(timezone="UTC")

    # Demand forecasts — every 6 hours
    scheduler.add_job(refresh_forecasts, "interval", hours=6, id="forecasts")
    # Reorder suggestions — every 6 hours
    scheduler.add_job(refresh_reorder, "interval", hours=6, id="reorder")
    # Anomaly detection — every hour
    scheduler.add_job(refresh_anomalies, "interval", hours=1, id="anomalies")
    # Dead stock — every 24 hours
    scheduler.add_job(refresh_dead_stock, "interval", hours=24, id="dead_stock")
    # Trend insights — every 12 hours
    scheduler.add_job(refresh_insights, "interval", hours=12, id="insights")

    scheduler.start()
    logger.info("✅ AI background scheduler started")
    return scheduler
