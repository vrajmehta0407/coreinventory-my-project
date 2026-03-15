"""
FastAPI main entry point for CoreInventory AI Service.
Runs on port 8000 (localhost only).

Endpoints:
  GET  /health
  GET  /forecast?product_id=&days=
  GET  /reorder-suggestions
  GET  /low-stock?threshold_days=
  GET  /dead-stock?threshold_days=
  GET  /anomaly-detection?days_back=
  GET  /insights
  POST /categorize    body: { "name": str, "description": str }
  GET  /optimize
  POST /assistant     body: { "query": str }
"""
import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# Internal API key (shared secret with Node.js backend)
INTERNAL_KEY = os.environ.get("AI_INTERNAL_KEY", "coreinventory-ai-secret-key")


def verify_key(x_internal_key: Optional[str] = Header(default=None)):
    """Validate the internal secret key sent by Node.js proxy."""
    if x_internal_key != INTERNAL_KEY:
        raise HTTPException(status_code=403, detail="Forbidden: invalid internal key")


scheduler_instance = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global scheduler_instance
    from scheduler import start_scheduler
    scheduler_instance = start_scheduler()
    logger.info("🤖 CoreInventory AI Service started")
    yield
    if scheduler_instance:
        scheduler_instance.shutdown(wait=False)
    logger.info("🛑 CoreInventory AI Service stopped")


app = FastAPI(
    title="CoreInventory AI Service",
    version="1.0.0",
    description="AI microservice providing demand forecasting, anomaly detection, and inventory intelligence.",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# ─────────────────────────────────────
# Request / Response Models
# ─────────────────────────────────────

class CategorizeRequest(BaseModel):
    name: str
    description: Optional[str] = ""


class AssistantRequest(BaseModel):
    query: str


# ─────────────────────────────────────
# Routes
# ─────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "service": "CoreInventory AI", "version": "1.0.0"}


@app.get("/forecast")
def forecast(
    product_id: int = Query(..., description="Product ID to forecast"),
    days: int = Query(7, ge=1, le=30, description="Forecast horizon: 7, 14, or 30"),
    x_internal_key: Optional[str] = Header(default=None)
):
    verify_key(x_internal_key)
    from routers.forecast import forecast_product
    result = forecast_product(product_id, days)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return {"success": True, **result}


@app.get("/reorder-suggestions")
def reorder_suggestions(x_internal_key: Optional[str] = Header(default=None)):
    verify_key(x_internal_key)
    from routers.reorder import get_reorder_suggestions
    data = get_reorder_suggestions()
    return {"success": True, "count": len(data), "data": data}


@app.get("/low-stock")
def low_stock(
    threshold_days: int = Query(7, ge=1, le=30),
    x_internal_key: Optional[str] = Header(default=None)
):
    verify_key(x_internal_key)
    from routers.low_stock import get_low_stock_predictions
    data = get_low_stock_predictions(threshold_days)
    return {"success": True, "count": len(data), "data": data}


@app.get("/dead-stock")
def dead_stock(
    threshold_days: int = Query(90, ge=30, le=365),
    x_internal_key: Optional[str] = Header(default=None)
):
    verify_key(x_internal_key)
    from routers.dead_stock import get_dead_stock
    data = get_dead_stock(threshold_days)
    return {"success": True, "count": len(data), "data": data}


@app.get("/anomaly-detection")
def anomaly_detection(
    days_back: int = Query(30, ge=1, le=365),
    x_internal_key: Optional[str] = Header(default=None)
):
    verify_key(x_internal_key)
    from routers.anomaly import detect_anomalies
    data = detect_anomalies(days_back)
    return {"success": True, "count": len(data), "data": data}


@app.get("/insights")
def insights(x_internal_key: Optional[str] = Header(default=None)):
    verify_key(x_internal_key)
    from routers.insights import get_insights
    data = get_insights()
    return {"success": True, "data": data}


@app.post("/categorize")
def categorize(
    body: CategorizeRequest,
    x_internal_key: Optional[str] = Header(default=None)
):
    verify_key(x_internal_key)
    from routers.categorize import suggest_category
    result = suggest_category(body.name, body.description or "")
    return {"success": True, **result}


@app.get("/optimize")
def optimize(x_internal_key: Optional[str] = Header(default=None)):
    verify_key(x_internal_key)
    from routers.optimize import get_optimization_recommendations
    data = get_optimization_recommendations()
    return {"success": True, "count": len(data), "data": data}


@app.post("/assistant")
def assistant(
    body: AssistantRequest,
    x_internal_key: Optional[str] = Header(default=None)
):
    verify_key(x_internal_key)
    from routers.assistant import parse_and_answer
    result = parse_and_answer(body.query)
    return {"success": True, **result}
