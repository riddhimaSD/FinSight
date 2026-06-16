"""
schemas.py — Pydantic request/response models for OmniSight API.
All data flowing in and out of the FastAPI endpoints is validated here.
"""

from __future__ import annotations
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, field_validator


# ─────────────────────────────────────────────────────────────────────────────
# REQUEST MODELS
# ─────────────────────────────────────────────────────────────────────────────

class ScenarioParams(BaseModel):
    """
    Optional what-if scenario modifiers extracted by the LLM agent.
    All fields default to 0 (no change) so the math engine can always
    apply them without conditional checks.
    """
    payment_delay_days: int   = Field(default=0,   ge=-365,    le=365,  description="Shift receivables forward N days")
    revenue_modifier_pct: float = Field(default=0.0, ge=-100.0, le=500.0, description="% change in revenue (+/-)")
    expense_modifier_pct: float = Field(default=0.0, ge=-100.0, le=500.0, description="% change in expenses (+/-)")
    scenario_summary: str     = Field(default="",  description="Human-readable summary from LLM")


class ForecastRequest(BaseModel):
    """
    Primary request payload sent by the React frontend.
    """
    domain: str = Field(
        ...,
        description="One of: sme_revenue | bank_transactions | agri_prices",
        pattern="^(sme_revenue|bank_transactions|agri_prices)$",
    )
    horizon_days: int = Field(
        default=30,
        ge=7,
        le=90,
        description="Number of future days to forecast",
    )
    confidence_level: float = Field(
        default=0.90,
        ge=0.50,
        le=0.99,
        description="Conformal prediction confidence (0.90 = 90%)",
    )
    show_baseline: bool = Field(
        default=True,
        description="Include seasonal-naive baseline in response",
    )
    scenario: Optional[ScenarioParams] = Field(
        default=None,
        description="What-if scenario parameters (None = no scenario)",
    )


class ScenarioTextRequest(BaseModel):
    """
    Natural-language what-if query from the chat input.
    """
    user_text: str = Field(..., min_length=3, max_length=500)
    domain: str    = Field(..., pattern="^(sme_revenue|bank_transactions|agri_prices)$")


# ─────────────────────────────────────────────────────────────────────────────
# RESPONSE MODELS
# ─────────────────────────────────────────────────────────────────────────────

class ChartPoint(BaseModel):
    """One data point on the forecast chart."""
    date: str
    actual:      Optional[float] = None   # historical value (None for future)
    forecast:    Optional[float] = None   # primary HW forecast
    upper_bound: Optional[float] = None   # conformal upper bound
    lower_bound: Optional[float] = None   # conformal lower bound
    baseline:    Optional[float] = None   # seasonal-naive baseline
    ma_forecast: Optional[float] = None   # moving-average model
    lr_forecast: Optional[float] = None   # linear-regression model
    trust_score: Optional[float] = None   # 0-100 trust score
    opacity:     Optional[float] = None   # 1.0→0.2 for blurry-line UX
    is_anomaly:  Optional[int]   = None   # 1 = anomaly flag
    is_changepoint: Optional[int] = None  # 1 = regime change flag


class AnomalyDetail(BaseModel):
    date:     str
    actual:   float
    expected: float
    severity: float
    label:    str   # "Critical" | "High" | "Medium" | "Low"


class PatternChange(BaseModel):
    date:        str
    cusum_value: float
    description: str


class ImpactInsight(BaseModel):
    """LLM-generated business impact translation (Agent 2 output)."""
    headline:           str
    impact_translation: str
    recommendation:     str
    trust_label:        str
    data_quality_score: float
    is_fallback:        bool = False


class AnomalyAlert(BaseModel):
    """LLM-generated explanation for a specific anomaly (Agent 2b output)."""
    date:                str
    severity_label:      str
    anomaly_headline:    str
    anomaly_explanation: str
    anomaly_action:      str
    is_fallback:         bool = False


class ImpactSummary(BaseModel):
    """Math-engine computed business impact (Feature 2)."""
    impact_type:        str
    impact_detail:      str
    risk_level:         str   # "Critical" | "High" | "Medium" | "Low"
    pct_change_vs_avg:  float
    forecast_mean:      float
    forecast_min:       float
    forecast_max:       float
    historical_mean:    float
    currency:           str


class DataQualityBreakdown(BaseModel):
    """Detailed data quality metrics (Feature 7a)."""
    score:          float   # 0-100 overall
    completeness:   float   # % of non-missing rows
    missing_count:  int
    missing_pct:    float
    outlier_count:  int
    outlier_pct:    float
    noise_level:    str     # "Low" | "Medium" | "High" | "Very High"
    stability:      float   # 0-100
    total_rows:     int


class ForecastResponse(BaseModel):
    """Complete response payload returned to the React frontend."""
    domain:           str
    horizon_days:     int
    chart_data:       List[ChartPoint]
    anomalies:        List[AnomalyDetail]
    anomaly_alerts:   List[AnomalyAlert]
    pattern_changes:  List[PatternChange]
    hops:             List[List[float]]    # Feature 6b: 20 bootstrapped paths
    impact_summary:   ImpactSummary        # Feature 2: business impact
    data_quality:     DataQualityBreakdown # Feature 7a: quality breakdown
    insights:         ImpactInsight
    scenario_active:  bool
    scenario_summary: str
    meta:             Dict[str, Any]
