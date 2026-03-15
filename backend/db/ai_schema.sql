-- AI Intelligence Layer Schema Extensions
-- Run once to add AI tables to the existing inventory.sqlite

PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

-- Demand forecast cache
CREATE TABLE IF NOT EXISTS ai_forecasts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  forecast_date DATE NOT NULL,
  horizon_days INTEGER NOT NULL,
  predicted_qty REAL NOT NULL,
  confidence_low REAL,
  confidence_high REAL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(product_id, forecast_date, horizon_days)
);

-- Reorder recommendations
CREATE TABLE IF NOT EXISTS ai_reorder_suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  current_stock INTEGER NOT NULL,
  predicted_demand_30d REAL NOT NULL,
  suggested_reorder_qty INTEGER NOT NULL,
  safety_stock INTEGER NOT NULL,
  lead_time_days INTEGER NOT NULL DEFAULT 7,
  urgency TEXT CHECK(urgency IN ('critical','high','medium','low')),
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Anomaly event log
CREATE TABLE IF NOT EXISTS ai_anomaly_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  movement_id INTEGER REFERENCES stock_movements(id) ON DELETE SET NULL,
  anomaly_type TEXT NOT NULL,
  severity TEXT CHECK(severity IN ('low','medium','high','critical')),
  description TEXT NOT NULL,
  z_score REAL,
  detected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  acknowledged INTEGER DEFAULT 0
);

-- Dead stock detection results
CREATE TABLE IF NOT EXISTS ai_dead_stock (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  last_movement_at DATETIME,
  days_dormant INTEGER NOT NULL,
  current_stock INTEGER NOT NULL,
  estimated_holding_cost REAL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(product_id)
);

-- General AI insights cache (JSON blobs)
CREATE TABLE IF NOT EXISTS ai_insights_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  insight_type TEXT NOT NULL UNIQUE,
  data TEXT NOT NULL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_forecasts_product ON ai_forecasts(product_id);
CREATE INDEX IF NOT EXISTS idx_ai_anomaly_detected ON ai_anomaly_logs(detected_at);
CREATE INDEX IF NOT EXISTS idx_ai_reorder_urgency ON ai_reorder_suggestions(urgency);
