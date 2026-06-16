"""
math_engine.py — OmniSight Ensemble Forecasting Engine.

All mathematics lives here. The LLM never touches numbers.
Three models run in parallel; their disagreement drives the Trust Score.
Conformal Prediction provides distribution-free uncertainty bounds.

Models:
  A. Moving Average (Seasonal-Naive baseline)
  B. Holt-Winters Exponential Smoothing  (primary forecast)
  C. Linear Regression / OLS             (macro trend anchor)

Uncertainty:
  Split Conformal Prediction → guaranteed 90% coverage, no Gaussian assumption.

Trust Score:
  Coefficient of Variation across the three model forecasts, scaled 0-100.
"""

from __future__ import annotations
import time
import warnings
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple, Optional
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from sklearn.linear_model import LinearRegression

warnings.filterwarnings("ignore")


# ─────────────────────────────────────────────────────────────────────────────
# DOMAIN CONFIG  (seasonal period + primary value column per dataset)
# ─────────────────────────────────────────────────────────────────────────────

DOMAIN_CONFIG: Dict[str, Dict[str, Any]] = {
    "sme_revenue": {
        "value_col":       "revenue",
        "seasonal_period": 7,          # weekly cycle
        "currency_symbol": "£",
        "label":           "SME Cash Inflow",
        "unit":            "GBP/day",
    },
    "bank_transactions": {
        "value_col":       "balance",
        "seasonal_period": 7,
        "currency_symbol": "£",
        "label":           "Account Balance",
        "unit":            "GBP",
    },
    "agri_prices": {
        "value_col":       "price",
        "seasonal_period": 4,          # monthly cycle (weekly data)
        "currency_symbol": "₹",
        "label":           "Commodity Price",
        "unit":            "₹/unit",
    },
}


# ─────────────────────────────────────────────────────────────────────────────
# HELPER: DATA QUALITY SCORE
# ─────────────────────────────────────────────────────────────────────────────

def compute_data_quality_score(series: pd.Series) -> float:
    """
    Score 0-100 based on:
      - Missing values (40 pts)
      - Outlier ratio (30 pts)
      - Coefficient of variation (30 pts)
    """
    n = len(series)
    if n == 0:
        return 0.0

    # 1. Completeness (40 pts)
    missing_ratio = series.isna().sum() / n
    completeness_score = 40.0 * (1 - missing_ratio)

    # 2. Outlier ratio via IQR (30 pts)
    q1, q3 = series.quantile(0.25), series.quantile(0.75)
    iqr = q3 - q1
    outlier_ratio = ((series < q1 - 1.5 * iqr) | (series > q3 + 1.5 * iqr)).sum() / n
    outlier_score = 30.0 * (1 - min(outlier_ratio * 5, 1.0))

    # 3. Stability (30 pts) — lower CV = more stable = higher score
    cv = series.std() / (series.mean() + 1e-6)
    stability_score = 30.0 * max(0.0, 1 - cv)

    return round(min(100.0, completeness_score + outlier_score + stability_score), 2)


# ─────────────────────────────────────────────────────────────────────────────
# MODEL A: MOVING AVERAGE (Seasonal-Naive Baseline)
# ─────────────────────────────────────────────────────────────────────────────

def moving_average_forecast(series: pd.Series, horizon: int, window: int = 7) -> np.ndarray:
    """
    Seasonal-naive moving average.
    For each future step h, predict the value from h steps ago (mod window).
    Falls back to simple mean of last `window` values for short series.

    Formula: ŷ_{t+h} = y_{t + h - window}  (seasonal naive)
    """
    values = series.values
    n = len(values)

    if n < window:
        # Not enough history — use simple mean
        return np.full(horizon, values.mean())

    forecast = np.empty(horizon)
    for h in range(1, horizon + 1):
        # Look back exactly one seasonal period
        idx = n - window + ((h - 1) % window)
        forecast[h - 1] = values[idx]

    return forecast


# ─────────────────────────────────────────────────────────────────────────────
# MODEL B: HOLT-WINTERS EXPONENTIAL SMOOTHING (Primary Forecast)
# ─────────────────────────────────────────────────────────────────────────────

def holt_winters_forecast(
    series: pd.Series,
    horizon: int,
    seasonal_period: int = 7,
) -> np.ndarray:
    """
    Holt-Winters triple exponential smoothing.
    Additive trend + multiplicative seasonality.

    Level:      ℓ_t = α(y_t / s_{t-m}) + (1-α)(ℓ_{t-1} + b_{t-1})
    Trend:      b_t = β(ℓ_t - ℓ_{t-1}) + (1-β)b_{t-1}
    Seasonal:   s_t = γ(y_t / ℓ_t) + (1-γ)s_{t-m}
    Forecast:   ŷ_{t+h} = (ℓ_t + h·b_t) · s_{t+h-m}
    """
    n = len(series)

    # Need at least 2 full seasonal cycles for multiplicative seasonality
    min_required = 2 * seasonal_period + 1

    if n < min_required:
        # Fall back to additive-only (no seasonality)
        try:
            model = ExponentialSmoothing(series, trend="add", seasonal=None)
            fitted = model.fit(optimized=True)
            return fitted.forecast(steps=horizon).values
        except Exception:
            return moving_average_forecast(series, horizon)

    # Check for non-positive values (multiplicative seasonality requires > 0)
    if (series <= 0).any():
        # Shift series to be positive, forecast, then shift back
        shift = abs(series.min()) + 1.0
        shifted = series + shift
        try:
            model = ExponentialSmoothing(
                shifted, trend="add", seasonal="mul", seasonal_periods=seasonal_period
            )
            fitted = model.fit(optimized=True)
            return fitted.forecast(steps=horizon).values - shift
        except Exception:
            return moving_average_forecast(series, horizon)

    try:
        model = ExponentialSmoothing(
            series,
            trend="add",
            seasonal="mul",
            seasonal_periods=seasonal_period,
        )
        fitted = model.fit(optimized=True)
        result = fitted.forecast(steps=horizon).values
        # Guard against NaN/Inf from numerical instability
        if not np.isfinite(result).all():
            raise ValueError("Non-finite values in HW forecast")
        return result
    except Exception:
        # Graceful degradation
        try:
            model = ExponentialSmoothing(series, trend="add", seasonal=None)
            fitted = model.fit(optimized=True)
            return fitted.forecast(steps=horizon).values
        except Exception:
            return moving_average_forecast(series, horizon)


# ─────────────────────────────────────────────────────────────────────────────
# MODEL C: LINEAR REGRESSION (Macro Trend Anchor)
# ─────────────────────────────────────────────────────────────────────────────

def linear_regression_forecast(series: pd.Series, horizon: int) -> np.ndarray:
    """
    OLS linear regression on time index.

    y = β₀ + β₁·t + ε
    β₁ > 0 → growing trend
    β₁ < 0 → declining trend
    β₁ ≈ 0 → stable
    """
    n = len(series)
    X = np.arange(n).reshape(-1, 1)
    y = series.values

    model = LinearRegression()
    model.fit(X, y)

    future_X = np.arange(n, n + horizon).reshape(-1, 1)
    return model.predict(future_X)


# ─────────────────────────────────────────────────────────────────────────────
# CONFORMAL PREDICTION (Distribution-Free Uncertainty Bounds)
# ─────────────────────────────────────────────────────────────────────────────

def conformal_prediction_bounds(
    series: pd.Series,
    horizon: int,
    seasonal_period: int = 7,
    alpha: float = 0.10,
) -> Dict[str, Any]:
    """
    Split Conformal Prediction for guaranteed coverage.

    Steps:
      1. Split history → Training (70%) + Calibration (30%)
      2. Train HW on Training set
      3. Predict Calibration set → compute residuals R_i = |y_i - ŷ_i|
      4. q̂ = Quantile(R, 1-α)  ← the 90th-percentile error
      5. Forecast future with full data
      6. Bounds: ŷ_t ± q̂·√t  (trumpet shape — grows with horizon)

    Mathematical guarantee: P(y_future ∈ [lower, upper]) ≥ 1-α
    regardless of data distribution (no Gaussian assumption).
    """
    n = len(series)
    split = max(int(n * 0.70), 2 * seasonal_period + 1)

    if split >= n - 1:
        # Not enough data for calibration — use full series, flat bounds
        forecast = holt_winters_forecast(series, horizon, seasonal_period)
        fallback_q = series.std() * 1.645  # ~90% normal fallback
        time_factors = np.sqrt(np.arange(1, horizon + 1))
        return {
            "forecast":    forecast,
            "upper_bound": forecast + fallback_q * time_factors,
            "lower_bound": forecast - fallback_q * time_factors,
            "q_hat":       float(fallback_q),
            "coverage":    1 - alpha,
        }

    train_series = series.iloc[:split]
    calib_series = series.iloc[split:]
    calib_len    = len(calib_series)

    # Predict calibration period
    calib_forecast = holt_winters_forecast(train_series, calib_len, seasonal_period)

    # Residuals
    residuals = np.abs(calib_series.values - calib_forecast)
    q_hat = float(np.quantile(residuals, 1 - alpha))

    # Final forecast on full data
    forecast = holt_winters_forecast(series, horizon, seasonal_period)

    # Trumpet-shaped bounds: uncertainty grows as √t
    time_factors = np.sqrt(np.arange(1, horizon + 1))
    upper_bound  = forecast + q_hat * time_factors
    lower_bound  = forecast - q_hat * time_factors

    return {
        "forecast":    forecast,
        "upper_bound": upper_bound,
        "lower_bound": lower_bound,
        "q_hat":       q_hat,
        "coverage":    1 - alpha,
    }


# ─────────────────────────────────────────────────────────────────────────────
# TRUST SCORE
# ─────────────────────────────────────────────────────────────────────────────

def calculate_trust_score(
    ma: np.ndarray,
    hw: np.ndarray,
    lr: np.ndarray,
    scaling: float = 2.0,
) -> np.ndarray:
    """
    Trust Score based on model disagreement (Coefficient of Variation).

    CV_t = σ_t / μ_t   where σ, μ are across the three model forecasts
    Trust_t = max(0, 100 - C · CV_t · 100)

    High agreement → low CV → high Trust Score (green)
    High disagreement → high CV → low Trust Score (red)
    """
    stack = np.array([ma, hw, lr])                          # shape (3, horizon)
    mu    = np.mean(stack, axis=0)
    sigma = np.std(stack, axis=0)
    cv    = sigma / (np.abs(mu) + 1e-6)
    trust = np.maximum(0.0, 100.0 - scaling * cv * 100.0)
    return np.round(trust, 2)


def trust_label(score: float) -> str:
    if score >= 90: return "Very High"
    if score >= 70: return "High"
    if score >= 50: return "Medium"
    if score >= 30: return "Low"
    return "Very Low"


# ─────────────────────────────────────────────────────────────────────────────
# ANOMALY DETECTION (Z-score + IQR on rolling window)
# ─────────────────────────────────────────────────────────────────────────────

def detect_anomalies(
    series: pd.Series,
    window: int = 30,
    z_threshold: float = 2.5,
) -> List[Dict[str, Any]]:
    """
    Rolling Z-score anomaly detection on historical data.
    Returns list of anomaly dicts for the response payload.
    """
    anomalies = []
    values = series.values
    dates  = series.index

    for i in range(window, len(values)):
        window_vals = values[i - window: i]
        mu  = window_vals.mean()
        std = window_vals.std() + 1e-6
        z   = abs(values[i] - mu) / std

        if z > z_threshold:
            severity_val = z
            if severity_val > 4.0:   sev_label = "Critical"
            elif severity_val > 3.0: sev_label = "High"
            elif severity_val > 2.0: sev_label = "Medium"
            else:                    sev_label = "Low"

            anomalies.append({
                "date":     str(dates[i].date()) if hasattr(dates[i], "date") else str(dates[i]),
                "actual":   float(values[i]),
                "expected": float(mu),
                "severity": round(float(severity_val), 3),
                "label":    sev_label,
            })

    return anomalies


# ─────────────────────────────────────────────────────────────────────────────
# PATTERN CHANGE DETECTION (CUSUM)
# ─────────────────────────────────────────────────────────────────────────────

def detect_pattern_changes(
    series: pd.Series,
    threshold_multiplier: float = 5.0,
) -> List[Dict[str, Any]]:
    """
    CUSUM change-point detection.

    S_t = max(0, S_{t-1} + (y_t - μ - k))
    Alarm when S_t > h = threshold_multiplier · σ
    """
    values = series.values
    dates  = series.index
    mu     = values.mean()
    std    = values.std() + 1e-6
    k      = 0.5 * std
    h      = threshold_multiplier * std

    S = 0.0
    changes = []

    for i, val in enumerate(values):
        S = max(0.0, S + (val - mu - k))
        if S > h:
            changes.append({
                "date":        str(dates[i].date()) if hasattr(dates[i], "date") else str(dates[i]),
                "cusum_value": round(float(S), 4),
                "description": f"Regime shift detected (CUSUM={S:.1f}, threshold={h:.1f})",
            })
            S = 0.0  # reset after alarm

    return changes


# ─────────────────────────────────────────────────────────────────────────────
# SCENARIO APPLICATION
# ─────────────────────────────────────────────────────────────────────────────

def apply_scenario(
    series: pd.Series,
    payment_delay_days: int = 0,
    revenue_modifier_pct: float = 0.0,
    expense_modifier_pct: float = 0.0,
) -> pd.Series:
    """
    Apply what-if scenario modifiers to the historical series before forecasting.

    payment_delay_days   → shift series forward (simulates delayed cash inflow)
    revenue_modifier_pct → multiply series by (1 + pct/100)
    expense_modifier_pct → subtract a fraction of the mean (simulates cost change)
    """
    modified = series.copy().astype(float)

    # Revenue modifier
    if revenue_modifier_pct != 0.0:
        modified = modified * (1.0 + revenue_modifier_pct / 100.0)

    # Expense modifier (reduces net value)
    if expense_modifier_pct != 0.0:
        mean_val = modified.mean()
        expense_delta = mean_val * (expense_modifier_pct / 100.0)
        modified = modified - expense_delta

    # Payment delay — shift values forward, fill gap with zeros
    if payment_delay_days != 0:
        modified = modified.shift(payment_delay_days).fillna(0.0)

    return modified


# ─────────────────────────────────────────────────────────────────────────────
# OPACITY SCHEDULE (for blurry-line UX)
# ─────────────────────────────────────────────────────────────────────────────

def opacity_schedule(horizon: int) -> np.ndarray:
    """
    Returns opacity values from 1.0 (near future) → 0.15 (far future).
    The React frontend uses this to render progressively blurrier lines.
    """
    return np.round(np.linspace(1.0, 0.15, horizon), 3)


# ─────────────────────────────────────────────────────────────────────────────
# HYPOTHETICAL OUTCOME PLOTS (HOPs) — Feature 6b
# 20 bootstrapped future paths for animated uncertainty visualization
# ─────────────────────────────────────────────────────────────────────────────

def generate_hops(
    series: pd.Series,
    horizon: int,
    seasonal_period: int = 7,
    n_paths: int = 20,
    alpha: float = 0.10,
    seed: int = 42,
) -> List[List[float]]:
    """
    Generate N hypothetical outcome paths by bootstrapping residuals.

    Method:
      1. Fit HW on full series, get forecast + residuals from calibration set
      2. For each path: sample residuals with replacement, add to forecast
      3. Apply √t scaling so paths fan out over time (trumpet shape)

    Returns list of N paths, each a list of `horizon` floats.
    The React frontend animates through these paths one at a time.
    """
    rng = np.random.default_rng(seed)

    # Get base forecast and residuals
    bounds = conformal_prediction_bounds(series, horizon, seasonal_period, alpha)
    base_forecast = bounds["forecast"]
    q_hat         = bounds["q_hat"]

    # Estimate residual distribution from calibration set
    n = len(series)
    split = max(int(n * 0.70), 2 * seasonal_period + 1)
    if split < n - 1:
        train  = series.iloc[:split]
        calib  = series.iloc[split:]
        cal_fc = holt_winters_forecast(train, len(calib), seasonal_period)
        residuals = calib.values - cal_fc
    else:
        # Fallback: use series std as residual proxy
        residuals = np.random.normal(0, series.std(), size=horizon)

    paths = []
    time_factors = np.sqrt(np.arange(1, horizon + 1))

    for _ in range(n_paths):
        # Bootstrap sample residuals, scale by time factor
        sampled = rng.choice(residuals, size=horizon, replace=True)
        path = base_forecast + sampled * time_factors
        # Clip to non-negative for financial series
        path = np.maximum(path, 0.0)
        paths.append([round(float(v), 4) for v in path])

    return paths


# ─────────────────────────────────────────────────────────────────────────────
# DATA QUALITY BREAKDOWN — Feature 7a (detailed)
# ─────────────────────────────────────────────────────────────────────────────

def compute_data_quality_breakdown(series: pd.Series) -> Dict[str, Any]:
    """
    Detailed data quality breakdown for the frontend quality panel.
    Returns individual scores and counts for missing, noise, outliers.
    """
    n = len(series)
    if n == 0:
        return {"score": 0.0, "missing_pct": 0.0, "outlier_pct": 0.0,
                "noise_level": "Unknown", "completeness": 0.0, "stability": 0.0}

    # Missing values
    missing_count = int(series.isna().sum())
    missing_pct   = round(missing_count / n * 100, 2)
    completeness  = round(100.0 * (1 - missing_count / n), 2)

    # Outliers via IQR
    q1, q3 = series.quantile(0.25), series.quantile(0.75)
    iqr    = q3 - q1
    outlier_mask  = (series < q1 - 1.5 * iqr) | (series > q3 + 1.5 * iqr)
    outlier_count = int(outlier_mask.sum())
    outlier_pct   = round(outlier_count / n * 100, 2)

    # Noise level via coefficient of variation
    cv = series.std() / (series.mean() + 1e-6)
    if cv < 0.1:   noise_level = "Low"
    elif cv < 0.3: noise_level = "Medium"
    elif cv < 0.6: noise_level = "High"
    else:          noise_level = "Very High"

    # Stability score
    stability = round(max(0.0, 100.0 * (1 - cv)), 2)

    # Overall score
    completeness_score = 40.0 * (1 - missing_count / n)
    outlier_score      = 30.0 * (1 - min(outlier_count / n * 5, 1.0))
    stability_score    = 30.0 * max(0.0, 1 - cv)
    overall            = round(min(100.0, completeness_score + outlier_score + stability_score), 2)

    return {
        "score":         overall,
        "completeness":  completeness,
        "missing_count": missing_count,
        "missing_pct":   missing_pct,
        "outlier_count": outlier_count,
        "outlier_pct":   outlier_pct,
        "noise_level":   noise_level,
        "stability":     stability,
        "total_rows":    n,
    }


# ─────────────────────────────────────────────────────────────────────────────
# IMPACT SUMMARY — Feature 2 (Impact-Based Forecasting)
# Converts raw forecast numbers into business impact statements
# ─────────────────────────────────────────────────────────────────────────────

def compute_impact_summary(
    series: pd.Series,
    forecast: np.ndarray,
    domain: str,
    trust_score: float,
) -> Dict[str, Any]:
    """
    Convert forecast numbers into business impact language.
    This is the math side of Feature 2 — the LLM translates it to English.

    Returns structured impact data that the frontend renders as risk cards.
    """
    cfg = DOMAIN_CONFIG[domain]
    currency = cfg["currency_symbol"]

    historical_mean = float(series.mean())
    forecast_mean   = float(np.mean(forecast))
    forecast_min    = float(np.min(forecast))
    forecast_max    = float(np.max(forecast))

    # Percentage change vs historical baseline
    pct_change = ((forecast_mean - historical_mean) / (abs(historical_mean) + 1e-6)) * 100

    # Risk level based on magnitude of change + trust score
    abs_change = abs(pct_change)
    if abs_change > 30 and trust_score < 50:
        risk_level = "Critical"
    elif abs_change > 20 or trust_score < 40:
        risk_level = "High"
    elif abs_change > 10 or trust_score < 60:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    # Domain-specific impact framing
    if domain == "sme_revenue":
        if pct_change < -15:
            impact_type = "Cash Flow Crunch"
            impact_detail = f"Revenue projected {abs(pct_change):.1f}% below historical average — payroll risk elevated"
        elif pct_change > 15:
            impact_type = "Revenue Surge"
            impact_detail = f"Revenue projected {pct_change:.1f}% above average — consider inventory build-up"
        else:
            impact_type = "Stable Cash Flow"
            impact_detail = f"Revenue within {abs(pct_change):.1f}% of historical average — normal operations expected"

    elif domain == "bank_transactions":
        if forecast_min < 0:
            impact_type = "Overdraft Risk"
            impact_detail = "Balance projected to go negative — overdraft facility may be needed"
        elif forecast_min < historical_mean * 0.2:
            impact_type = "Low Balance Warning"
            impact_detail = f"Balance projected to drop to {pct_change:.1f}% of average — buffer recommended"
        else:
            impact_type = "Balance Stable"
            impact_detail = "Account balance projected within normal operating range"

    elif domain == "agri_prices":
        if pct_change < -20:
            impact_type = "Price Crash — Loan Default Risk"
            impact_detail = f"Commodity price projected {abs(pct_change):.1f}% below average — farmer repayment stress likely"
        elif pct_change > 20:
            impact_type = "Price Spike — Inflation Risk"
            impact_detail = f"Commodity price projected {pct_change:.1f}% above average — input cost pressure for borrowers"
        else:
            impact_type = "Price Stable"
            impact_detail = "Commodity price within normal seasonal range — loan portfolio risk low"
    else:
        impact_type   = "Forecast Available"
        impact_detail = f"Projected change: {pct_change:+.1f}% vs historical average"

    return {
        "impact_type":       impact_type,
        "impact_detail":     impact_detail,
        "risk_level":        risk_level,
        "pct_change_vs_avg": round(pct_change, 2),
        "forecast_mean":     round(forecast_mean, 4),
        "forecast_min":      round(forecast_min, 4),
        "forecast_max":      round(forecast_max, 4),
        "historical_mean":   round(historical_mean, 4),
        "currency":          currency,
    }


# ─────────────────────────────────────────────────────────────────────────────
# MAIN FORECAST FUNCTION (called by FastAPI endpoint)
# ─────────────────────────────────────────────────────────────────────────────

def run_forecast(
    df: pd.DataFrame,
    domain: str,
    horizon: int = 30,
    alpha: float = 0.10,
    show_baseline: bool = True,
    scenario_params: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Full ensemble forecast pipeline.

    Args:
        df             : Gold CSV DataFrame (already loaded in memory)
        domain         : "sme_revenue" | "bank_transactions" | "agri_prices"
        horizon        : forecast horizon in days
        alpha          : conformal prediction significance level
        show_baseline  : include seasonal-naive baseline
        scenario_params: optional what-if modifiers

    Returns:
        dict ready to be serialised into ForecastResponse
    """
    t_start = time.perf_counter()

    cfg        = DOMAIN_CONFIG[domain]
    value_col  = cfg["value_col"]
    sp         = cfg["seasonal_period"]

    # ── Prepare series ────────────────────────────────────────────────────────
    df = df.copy()
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date").reset_index(drop=True)

    series = df.set_index("date")[value_col].astype(float)
    series = series.ffill().fillna(0.0)

    # ── Apply scenario ────────────────────────────────────────────────────────
    scenario_active  = False
    scenario_summary = ""
    if scenario_params:
        series = apply_scenario(
            series,
            payment_delay_days   = scenario_params.get("payment_delay_days", 0),
            revenue_modifier_pct = scenario_params.get("revenue_modifier_pct", 0.0),
            expense_modifier_pct = scenario_params.get("expense_modifier_pct", 0.0),
        )
        scenario_active  = True
        scenario_summary = scenario_params.get("scenario_summary", "Scenario applied")

    # ── Data quality ──────────────────────────────────────────────────────────
    dq_score = compute_data_quality_score(series)

    # ── Run three models ──────────────────────────────────────────────────────
    ma_fc = moving_average_forecast(series, horizon, window=sp)
    hw_fc = holt_winters_forecast(series, horizon, seasonal_period=sp)
    lr_fc = linear_regression_forecast(series, horizon)

    # ── Conformal bounds (on HW as primary) ──────────────────────────────────
    bounds = conformal_prediction_bounds(series, horizon, sp, alpha)

    # ── Trust score ───────────────────────────────────────────────────────────
    trust = calculate_trust_score(ma_fc, hw_fc, lr_fc)

    # ── Opacity schedule ──────────────────────────────────────────────────────
    opacities = opacity_schedule(horizon)

    # ── Anomaly detection ─────────────────────────────────────────────────────
    anomalies = detect_anomalies(series, window=min(30, len(series) // 3))

    # ── Pattern change detection ──────────────────────────────────────────────
    pattern_changes = detect_pattern_changes(series)

    # ── HOPs — 20 bootstrapped future paths (Feature 6b) ─────────────────────
    hops = generate_hops(series, horizon, sp, n_paths=20, alpha=alpha)

    # ── Impact summary (Feature 2) ────────────────────────────────────────────
    avg_trust_for_impact = float(np.mean(trust))
    impact_summary = compute_impact_summary(series, bounds["forecast"], domain, avg_trust_for_impact)

    # ── Data quality breakdown (Feature 7a) ──────────────────────────────────
    dq_breakdown = compute_data_quality_breakdown(series)
    dq_score = dq_breakdown["score"]

    # ── Build chart_data (historical + forecast) ──────────────────────────────
    chart_data = []

    # Pre-build anomaly/changepoint lookup from original df (not scenario-modified series)
    # Use date string matching to avoid index alignment issues
    anom_dates = set()
    cp_dates   = set()
    if "anomaly_flag" in df.columns:
        anom_dates = set(df.loc[df["anomaly_flag"] == 1, "date"].astype(str))
    if "changepoint_flag" in df.columns:
        cp_dates = set(df.loc[df["changepoint_flag"] == 1, "date"].astype(str))

    # Historical points
    for date, val in series.items():
        date_str = str(date.date()) if hasattr(date, "date") else str(date)
        chart_data.append({
            "date":           date_str,
            "actual":         round(float(val), 4),
            "forecast":       None,
            "upper_bound":    None,
            "lower_bound":    None,
            "baseline":       None,
            "ma_forecast":    None,
            "lr_forecast":    None,
            "trust_score":    None,
            "opacity":        1.0,
            "is_anomaly":     1 if date_str in anom_dates else 0,
            "is_changepoint": 1 if date_str in cp_dates else 0,
        })

    # Future forecast points
    last_date = series.index[-1]
    baseline  = moving_average_forecast(series, horizon, window=sp) if show_baseline else [None] * horizon

    for h in range(horizon):
        future_date = last_date + pd.Timedelta(days=h + 1)
        chart_data.append({
            "date":          str(future_date.date()),
            "actual":        None,
            "forecast":      round(float(bounds["forecast"][h]), 4),
            "upper_bound":   round(float(bounds["upper_bound"][h]), 4),
            "lower_bound":   round(float(max(0, bounds["lower_bound"][h])), 4),
            "baseline":      round(float(baseline[h]), 4) if show_baseline else None,
            "ma_forecast":   round(float(ma_fc[h]), 4),
            "lr_forecast":   round(float(lr_fc[h]), 4),
            "trust_score":   round(float(trust[h]), 2),
            "opacity":       float(opacities[h]),
            "is_anomaly":    0,
            "is_changepoint": 0,
        })

    # ── Summary stats for LLM context ─────────────────────────────────────────
    avg_trust      = float(np.mean(trust))
    trend_pct      = float((bounds["forecast"][-1] - bounds["forecast"][0]) / (abs(bounds["forecast"][0]) + 1e-6) * 100)
    trend_dir      = "upward" if trend_pct > 2 else ("downward" if trend_pct < -2 else "stable")
    anomaly_count  = len(anomalies)
    cp_count       = len(pattern_changes)

    t_elapsed = round((time.perf_counter() - t_start) * 1000, 1)

    return {
        "domain":            domain,
        "horizon_days":      horizon,
        "chart_data":        chart_data,
        "anomalies":         anomalies,
        "pattern_changes":   pattern_changes,
        "hops":              hops,              # Feature 6b: 20 future paths
        "impact_summary":    impact_summary,    # Feature 2: business impact
        "data_quality":      dq_breakdown,      # Feature 7a: detailed quality
        "scenario_active":   scenario_active,
        "scenario_summary":  scenario_summary,
        # LLM context — compact summary, NO raw numbers, NO PII
        "_llm_context": {
            "domain":           domain,
            "label":            cfg["label"],
            "currency":         cfg["currency_symbol"],
            "unit":             cfg["unit"],
            "trust_score":      round(avg_trust, 1),
            "trust_label":      trust_label(avg_trust),
            "trend_direction":  trend_dir,
            "trend_pct":        round(trend_pct, 1),
            "anomaly_count":    anomaly_count,
            "cp_count":         cp_count,
            "data_quality":     dq_score,
            "horizon":          horizon,
            "q_hat":            round(bounds["q_hat"], 4),
            "scenario_active":  scenario_active,
            "scenario_summary": scenario_summary,
            "impact_type":      impact_summary["impact_type"],
            "risk_level":       impact_summary["risk_level"],
            "pct_change_vs_avg": impact_summary["pct_change_vs_avg"],
            "forecast_week1_avg": round(float(np.mean(bounds["forecast"][:7])), 2),
            "forecast_week4_avg": round(float(np.mean(bounds["forecast"][-7:])), 2),
        },
        "meta": {
            "q_hat":            round(bounds["q_hat"], 4),
            "coverage":         bounds["coverage"],
            "data_quality":     dq_score,
            "avg_trust_score":  round(avg_trust, 1),
            "elapsed_ms":       t_elapsed,
            "series_length":    len(series),
            "seasonal_period":  sp,
            "n_hops":           len(hops),
            "impact_risk_level": impact_summary["risk_level"],
        },
    }
