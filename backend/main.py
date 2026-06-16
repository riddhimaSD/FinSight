"""
main.py — OmniSight FastAPI Application Entry Point.

Architecture:
  POST /api/forecast        → full ensemble forecast + LLM insights
  POST /api/scenario/parse  → NL text → scenario parameters (Agent 1)
  GET  /api/health          → liveness check
  GET  /api/domains         → list available domains

Data is loaded ONCE at startup into RAM — API responds in <500ms.
"""

from __future__ import annotations
import os
import logging
from pathlib import Path
from contextlib import asynccontextmanager
from typing import Dict

import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from schemas import (
    ForecastRequest,
    ForecastResponse,
    ScenarioTextRequest,
    ChartPoint,
    AnomalyDetail,
    AnomalyAlert,
    PatternChange,
    ImpactInsight,
    ImpactSummary,
    DataQualityBreakdown,
)
from math_engine import run_forecast, DOMAIN_CONFIG
from llm_copilot import extract_scenario, generate_insights, generate_anomaly_alerts_batch, generate_upload_feedback

# ─────────────────────────────────────────────────────────────────────────────
# CONFIGURATION
# ─────────────────────────────────────────────────────────────────────────────

load_dotenv()
logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(name)s  %(message)s")
logger = logging.getLogger("omnisight.api")

DATA_DIR = Path(__file__).parent / "data"

DOMAIN_FILES: Dict[str, str] = {
    "sme_revenue":       "sme_revenue_gold.csv",
    "bank_transactions": "bank_transactions_gold.csv",
    "agri_prices":       "agri_prices_gold.csv",
}

# Global DataFrames — loaded once at startup
_DATA_STORE: Dict[str, pd.DataFrame] = {}
_USER_SESSIONS: Dict[str, Dict[str, pd.DataFrame]] = {}


# ─────────────────────────────────────────────────────────────────────────────
# LIFESPAN (startup / shutdown)
# ─────────────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load all Gold CSVs into RAM on startup."""
    logger.info("Loading Gold CSVs into memory …")
    for domain, filename in DOMAIN_FILES.items():
        path = DATA_DIR / filename
        if not path.exists():
            logger.warning(f"  ⚠️  {filename} not found at {path} — domain '{domain}' unavailable")
            continue
        df = pd.read_csv(path, parse_dates=["date"])
        _DATA_STORE[domain] = df
        logger.info(f"  ✅  {domain}: {len(df):,} rows loaded from {filename}")

    if not _DATA_STORE:
        logger.error("No datasets loaded — place Gold CSVs in backend/data/")

    yield  # app runs here

    logger.info("Shutting down OmniSight API")


# ─────────────────────────────────────────────────────────────────────────────
# APP INSTANCE
# ─────────────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="OmniSight API",
    description="AI Predictive Forecasting — NatWest Hackathon 2026",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow React dev server + production Vercel URL
cors_origins_raw = os.environ.get(
    "CORS_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000,https://fin-sight-v2.vercel.app"
)
cors_origins = [o.strip() for o in cors_origins_raw.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────────────────────────────────────
# HELPER: build Pydantic response from raw dict
# ─────────────────────────────────────────────────────────────────────────────

def _build_response(raw: dict, insights: dict, anomaly_alerts: list) -> ForecastResponse:
    chart_data   = [ChartPoint(**pt) for pt in raw["chart_data"]]
    anomalies    = [AnomalyDetail(**a) for a in raw["anomalies"]]
    anom_alerts  = [AnomalyAlert(**a) for a in anomaly_alerts]
    pattern_ch   = [PatternChange(**p) for p in raw["pattern_changes"]]
    insight_obj  = ImpactInsight(**insights)
    impact_obj   = ImpactSummary(**raw["impact_summary"])
    dq_obj       = DataQualityBreakdown(**raw["data_quality"])

    return ForecastResponse(
        domain           = raw["domain"],
        horizon_days     = raw["horizon_days"],
        chart_data       = chart_data,
        anomalies        = anomalies,
        anomaly_alerts   = anom_alerts,
        pattern_changes  = pattern_ch,
        hops             = raw["hops"],
        impact_summary   = impact_obj,
        data_quality     = dq_obj,
        insights         = insight_obj,
        scenario_active  = raw["scenario_active"],
        scenario_summary = raw["scenario_summary"],
        meta             = raw["meta"],
    )


# ─────────────────────────────────────────────────────────────────────────────
# ROUTES
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {
        "status":          "ok",
        "loaded_domains":  list(_DATA_STORE.keys()),
        "version":         "1.0.0",
    }


@app.get("/api/domains")
def list_domains():
    return {
        "domains": [
            {
                "id":    "sme_revenue",
                "label": "SME Banking — Cash Flow Forecaster",
                "icon":  "🏭",
                "rows":  len(_DATA_STORE.get("sme_revenue", [])),
            },
            {
                "id":    "bank_transactions",
                "label": "Retail Banking — Wallet Squeeze Predictor",
                "icon":  "🏦",
                "rows":  len(_DATA_STORE.get("bank_transactions", [])),
            },
            {
                "id":    "agri_prices",
                "label": "Agri-Banking — Repayment Stress Radar",
                "icon":  "🌾",
                "rows":  len(_DATA_STORE.get("agri_prices", [])),
            },
        ]
    }


@app.post("/api/upload")
async def upload_csv(
    domain: str = Form(...),
    file: UploadFile = File(...),
    x_session_id: str = Header(None)
):
    """
    Handle real CSV uploads to overwrite the default dataset in memory.
    Smart column matching: case-insensitive, alias-aware.
    """
    if domain not in DOMAIN_CONFIG:
        raise HTTPException(status_code=400, detail=f"Unknown domain: {domain}")
    
    try:
        df = pd.read_csv(file.file)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read CSV: {str(e)}")
    
    # Normalize all column names to lowercase + strip whitespace
    df.columns = [c.strip().lower() for c in df.columns]
    
    # Smart date column detection
    date_aliases = ["date", "dates", "timestamp", "time", "day", "period", "dt"]
    date_col = None
    for alias in date_aliases:
        if alias in df.columns:
            date_col = alias
            break
    if date_col is None:
        feedback = generate_upload_feedback(domain, list(df.columns))
        raise HTTPException(
            status_code=400,
            detail=feedback
        )
    if date_col != "date":
        df = df.rename(columns={date_col: "date"})
    
    # Smart value column detection — exact match first, then substring match
    value_col = DOMAIN_CONFIG[domain]["value_col"]
    value_keywords = {
        "revenue": ["revenue", "sales", "income", "cash_flow", "cashflow", "inflow"],
        "balance": ["balance", "net_balance"],
        "price":   ["price", "cost", "rate", "close"],
    }
    keywords = value_keywords.get(value_col, [value_col])
    
    found_col = None
    # Pass 1: exact match
    if value_col in df.columns:
        found_col = value_col
    else:
        for kw in keywords:
            if kw in df.columns:
                found_col = kw
                break
    # Pass 2: substring match (e.g. 'daily_gross_revenue' contains 'revenue')
    if found_col is None:
        for col in df.columns:
            for kw in keywords:
                if kw in col:
                    found_col = col
                    break
            if found_col:
                break
    # Pass 3: generic fallback — try 'amount', 'value', 'total'
    if found_col is None:
        for generic in ["amount", "value", "total"]:
            if generic in df.columns:
                found_col = generic
                break
    if found_col is None:
        feedback = generate_upload_feedback(domain, list(df.columns))
        raise HTTPException(
            status_code=400,
            detail=feedback
        )
    if found_col != value_col:
        df = df.rename(columns={found_col: value_col})
        logger.info(f"  🔄  Mapped column '{found_col}' → '{value_col}'")
        
    # Parse date
    try:
        df["date"] = pd.to_datetime(df["date"])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse 'date' column: {str(e)}")
    
    # Ensure value column is numeric
    try:
        df[value_col] = pd.to_numeric(df[value_col], errors="coerce")
        df = df.dropna(subset=[value_col])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse '{value_col}' as numeric: {str(e)}")
    
    if len(df) < 10:
        raise HTTPException(status_code=400, detail=f"Too few valid rows ({len(df)}). Need at least 10 rows with valid date and {value_col}.")
        
    # Store in memory for this session, or global if no session
    if x_session_id:
        if x_session_id not in _USER_SESSIONS:
            _USER_SESSIONS[x_session_id] = {}
        _USER_SESSIONS[x_session_id][domain] = df
        logger.info(f"  📥  [Session {x_session_id[-6:]}] {domain}: {len(df):,} rows overridden by uploaded file: {file.filename}")
    else:
        _DATA_STORE[domain] = df
        logger.info(f"  📥  [GLOBAL] {domain}: {len(df):,} rows overridden by uploaded file: {file.filename}")
    
    return {"status": "success", "rows": len(df), "domain": domain, "columns_used": {"date": date_col, "value": found_col}}



@app.post("/api/forecast", response_model=ForecastResponse)
async def forecast(req: ForecastRequest, x_session_id: str = Header(None)):
    """
    Main forecast endpoint.

    Flow:
      1. Validate domain
      2. Run ensemble math engine (MA + HW + LR + Conformal + Trust Score)
      3. Call Gemini Agent 2 for business insight translation
      4. Return unified JSON response
    """
    df = _DATA_STORE.get(req.domain)
    
    # Override with session-specific DF if available
    is_session_data = False
    if x_session_id and x_session_id in _USER_SESSIONS and req.domain in _USER_SESSIONS[x_session_id]:
        df = _USER_SESSIONS[x_session_id][req.domain]
        is_session_data = True
        
    if df is None:
        raise HTTPException(
            status_code=404,
            detail=f"Domain '{req.domain}' not loaded. Available globally: {list(_DATA_STORE.keys())}",
        )
        
    logger.info(f"  🚀  Running forecast for {req.domain} (Session: {is_session_data}, Rows: {len(df)})")

    # Build scenario params dict if provided
    scenario_params = None
    if req.scenario:
        scenario_params = {
            "payment_delay_days":   req.scenario.payment_delay_days,
            "revenue_modifier_pct": req.scenario.revenue_modifier_pct,
            "expense_modifier_pct": req.scenario.expense_modifier_pct,
            "scenario_summary":     req.scenario.scenario_summary,
        }

    # Run math engine
    raw = run_forecast(
        df             = df,
        domain         = req.domain,
        horizon        = req.horizon_days,
        alpha          = 1.0 - req.confidence_level,
        show_baseline  = req.show_baseline,
        scenario_params = scenario_params,
    )

    # Generate LLM insights (Agent 2)
    insights = generate_insights(raw["_llm_context"])

    # Generate anomaly alerts (Agent 2b) — top 1 only to stay within rate limits
    domain_label = DOMAIN_CONFIG[req.domain]["label"]
    anomaly_alerts = generate_anomaly_alerts_batch(
        anomalies    = raw["anomalies"],
        domain_label = domain_label,
        max_alerts   = 1,
    )

    logger.info(
        f"Forecast: domain={req.domain} horizon={req.horizon_days}d "
        f"trust={raw['meta']['avg_trust_score']} "
        f"anomalies={len(raw['anomalies'])} "
        f"elapsed={raw['meta']['elapsed_ms']}ms"
    )

    return _build_response(raw, insights, anomaly_alerts)


@app.post("/api/scenario/parse")
async def parse_scenario(req: ScenarioTextRequest):
    """
    Agent 1: Parse natural language what-if query into scenario parameters.

    The React frontend calls this when the user types in the scenario chat box.
    The returned JSON is then passed back as the `scenario` field in /api/forecast.
    """
    result = extract_scenario(req.user_text)
    return result


@app.get("/api/llm/status")
def llm_status():
    """
    Check whether the Gemini LLM is configured and reachable.
    Returns llm_available: true/false so the frontend can show/hide
    the 'AI insights temporarily unavailable' indicator.
    """
    from llm_copilot import _get_client
    client  = _get_client()
    key_set = bool(os.environ.get("GEMINI_API_KEY", "").strip())
    key_ok  = key_set and os.environ.get("GEMINI_API_KEY", "") != "your_gemini_api_key_here"
    return {
        "llm_available":  client is not None,
        "api_key_set":    key_ok,
        "model_name":     "models/gemini-2.0-flash-lite",
        "fallback_active": client is None,
    }


class AnomalyExplainRequest(BaseModel):
    date:         str
    actual:       float
    expected:     float
    severity:     float
    label:        str
    domain:       str

@app.post("/api/anomaly/explain")
async def explain_anomaly(req: AnomalyExplainRequest):
    """
    Generate a plain-English explanation for a single anomaly.
    Called when the user hovers/clicks an anomaly marker on the chart.
    """
    from schemas import AnomalyAlert
    from llm_copilot import generate_anomaly_alert

    if req.domain not in DOMAIN_CONFIG:
        raise HTTPException(status_code=400, detail=f"Unknown domain: {req.domain}")

    domain_label = DOMAIN_CONFIG[req.domain]["label"]
    anomaly_dict = {
        "date":     req.date,
        "actual":   req.actual,
        "expected": req.expected,
        "severity": req.severity,
        "label":    req.label,
    }
    result = generate_anomaly_alert(anomaly_dict, domain_label)
    return result
