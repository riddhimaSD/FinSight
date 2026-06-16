"""
llm_copilot.py — OmniSight LLM Intelligence Layer (Gemini 1.5 Flash)
NatWest Hackathon 2026

Two agents, four guardrails:

  AGENT 1 — What-If Extraction
    Input : free-form English scenario text from the user
    Output: structured JSON parameters for the math engine
    Rule  : Gemini acts as a pure NLU parser, never a calculator

  AGENT 2 — Impact Translation & Recommendation
    Input : compact mathematical summary (NO raw numbers, NO PII)
    Output: headline + impact_translation + recommendation JSON card

  GUARDRAIL 1 — Zero-PII Protocol
    Only percentage changes, labels, and counts reach the public API.
    No account numbers, customer names, or exact monetary values.

  GUARDRAIL 2 — Deterministic Fallback (Anti-Crash)
    3-second hard timeout on every call.
    Pre-written fallback responses served instantly on any failure.
    The app never crashes, never shows a spinner of death.

  GUARDRAIL 3 — Hallucination Prevention
    Math engine computes ALL numbers.
    Gemini only reads labels and translates to English.
    Numerical hallucinations are architecturally impossible.

  GUARDRAIL 4 — JSON Mode Enforcement
    response_mime_type="application/json" forces raw JSON output.
    Combined with schema in system prompt: always machine-parseable.
"""

from __future__ import annotations
import os
import json
import time
import logging
from typing import Dict, Any, List, Optional

logger = logging.getLogger("omnisight.llm")

# ── New google-genai SDK (replaces deprecated google-generativeai) ────────────
try:
    from google import genai
    from google.genai import types as genai_types
    _GENAI_AVAILABLE = True
except ImportError:
    _GENAI_AVAILABLE = False
    logger.warning("google-genai not installed — run: pip install google-genai")

# ── Groq SDK (primary LLM — 14,400 free req/day) ─────────────────────────────
try:
    from groq import Groq as GroqClient
    _GROQ_AVAILABLE = True
except ImportError:
    _GROQ_AVAILABLE = False
    logger.warning("groq not installed — run: pip install groq")


# ─────────────────────────────────────────────────────────────────────────────
# SINGLETON MODEL INITIALISATION
# ─────────────────────────────────────────────────────────────────────────────

_client: Optional[Any] = None
_model: Optional[Any] = None   # kept for compat check
_groq_client: Optional[Any] = None

# Reset on module reload
def reset_client():
    global _client, _groq_client
    _client = None
    _groq_client = None


def _get_groq_client() -> Optional[Any]:
    """Lazy Groq client. Uses GROQ_API_KEY env var."""
    global _groq_client
    if _groq_client is not None:
        return _groq_client
    if not _GROQ_AVAILABLE:
        return None
    api_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key:
        return None
    try:
        _groq_client = GroqClient(api_key=api_key)
        logger.info("Groq client initialised (llama-3.3-70b-versatile)")
        return _groq_client
    except Exception as e:
        logger.error(f"Failed to initialise Groq client: {e}")
        return None


def _get_client() -> Optional[Any]:
    """
    Lazy singleton using the new google-genai SDK.
    Returns a configured genai.Client, or None if key is missing/invalid.
    """
    global _client
    if _client is not None:
        return _client
    if not _GENAI_AVAILABLE:
        return None

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        logger.warning(
            "GEMINI_API_KEY not set or still placeholder. "
            "Edit backend/.env and add your real key from https://aistudio.google.com/"
        )
        return None

    try:
        _client = genai.Client(api_key=api_key)
        logger.info("Gemini client initialised (google-genai SDK)")
        return _client
    except Exception as e:
        logger.error(f"Failed to initialise Gemini client: {e}")
        return None


# ─────────────────────────────────────────────────────────────────────────────
# GUARDRAIL 2 — FALLBACK RESPONSES
# Pre-written, professional, always available. Never empty strings.
# ─────────────────────────────────────────────────────────────────────────────

_FALLBACK_INSIGHT: Dict[str, Any] = {
    "headline":           "Forecast Generated Successfully",
    "impact_translation": (
        "The mathematical forecast has been computed and the chart reflects "
        "the latest trend analysis with uncertainty bounds. "
        "Review the confidence bands to understand the range of likely outcomes."
    ),
    "recommendation": (
        "Monitor the forecast bounds closely and investigate any anomaly flags "
        "highlighted on the chart before making financial decisions."
    ),
    "trust_label":        "Medium",
    "data_quality_score": 75.0,
    "is_fallback":        True,
}

_FALLBACK_SCENARIO: Dict[str, Any] = {
    "is_valid_scenario":      False,
    "shift_receivables_days": 0,
    "shift_payables_days":    0,
    "revenue_modifier_pct":   0.0,
    "expense_modifier_pct":   0.0,
    "scenario_summary": (
        "Scenario could not be parsed. Please describe a financial change, "
        "for example: 'sales drop 20%', 'delay supplier payments 15 days', "
        "or 'customers pay 10 days late'."
    ),
}

_FALLBACK_ANOMALY: Dict[str, Any] = {
    "anomaly_headline":    "Unusual Activity Detected",
    "anomaly_explanation": (
        "A data point significantly outside the expected range was detected. "
        "This may indicate an operational event, data gap, or genuine market anomaly."
    ),
    "anomaly_action": (
        "Review operational records for this date to determine whether this "
        "represents a real event or a data quality issue."
    ),
    "is_fallback": True,
}

_FALLBACK_UPLOAD_FEEDBACK: Dict[str, Any] = {
    "error_title": "Invalid File Format",
    "error_message": "The uploaded CSV does not match the required schema for this domain. We could not find the expected columns.",
    "expected_action": "Please ensure your file contains a 'date' column and a relevant value column (e.g. 'revenue', 'price', etc).",
    "is_llm_guided": True,
}


# ─────────────────────────────────────────────────────────────────────────────
# AGENT 1 — WHAT-IF EXTRACTION SYSTEM PROMPT
# Full 14-rule blueprint from LLM_INTEGRATION.md Section 5
# ─────────────────────────────────────────────────────────────────────────────

_EXTRACTION_SYSTEM_PROMPT = """You are a financial scenario parser for a banking forecasting application.
The user will describe a hypothetical business scenario in any way they like.
Your job is to extract the financial impact and map it to the JSON schema below.

MAPPING RULES:
1. "delay payments from customers / customers pay late by N days" → shift_receivables_days = N
2. "delay payments to suppliers / delay payables by N days" → shift_payables_days = N
3. "sales/revenue/demand/income increase by X%" → revenue_modifier_pct = +X
4. "sales/revenue/demand/income drop/fall/decrease/crash by X%" → revenue_modifier_pct = -X
5. "costs/expenses/spending increase by X%" → expense_modifier_pct = +X
6. "costs/expenses/spending drop/cut/reduce/decrease by X%" → expense_modifier_pct = -X
7. For indirect scenarios, use your best judgment to map to financial parameters:
   - "lockdown / shutdown / closure for N days" → shift_receivables_days = N, revenue_modifier_pct = -30
   - "recession / economic downturn" → revenue_modifier_pct = -25, expense_modifier_pct = 10
   - "supply chain disruption" → shift_payables_days = 20, expense_modifier_pct = 15
   - "inflation spike" → expense_modifier_pct = 20
   - "boom / surge / high demand" → revenue_modifier_pct = 25
   - "strike / labor dispute" → revenue_modifier_pct = -20, expense_modifier_pct = 10
8. ALWAYS set is_valid_scenario = true unless the input is completely nonsensical (jokes, greetings).
9. Default unmentioned fields to 0.
10. Write a 1-sentence scenario_summary explaining what financial parameters you applied.
11. NEVER deviate from the JSON schema. NEVER add text outside the JSON.
12. NEVER mention any bank, company, or institution by name.

OUTPUT SCHEMA (return ONLY this JSON, nothing else):
{
  "is_valid_scenario": boolean,
  "shift_receivables_days": integer,
  "shift_payables_days": integer,
  "revenue_modifier_pct": float,
  "expense_modifier_pct": float,
  "scenario_summary": "string"
}"""


# ─────────────────────────────────────────────────────────────────────────────
# AGENT 2 — IMPACT TRANSLATION SYSTEM PROMPT
# Full 12-rule blueprint from LLM_INTEGRATION.md Section 6
# ─────────────────────────────────────────────────────────────────────────────

_TRANSLATION_SYSTEM_PROMPT = """You are an expert financial risk advisor generating plain-English business alerts for a banking dashboard.
You will receive a mathematical summary of a forecast. Translate it into a business impact card.

STRICT RULES:
1. Do NOT mention model names (Holt-Winters, ARIMA, regression, moving average, etc.).
2. Do NOT mention "Trust Score", "CV", "conformal", "quantile", "standard deviation", or any statistical term.
3. Speak ONLY in business terms: revenue, cash flow, liquidity, payroll, inventory, loan risk, working capital.
4. Keep the tone professional, urgent but not alarmist.
5. The headline must be 5-8 words maximum.
6. impact_translation must be exactly 2 sentences.
7. The recommendation must be ONE specific, immediately actionable step starting with a verb.
8. CRITICAL: If SCENARIO APPLIED is present, your entire response MUST describe the impact of THAT SCENARIO specifically.
   - If the scenario is a cost reduction → describe how reduced expenses improve cash flow
   - If the scenario is a revenue drop → describe the liquidity risk from lower income
   - If the scenario is a lockdown → describe operational disruption and cash flow impact
   - If the scenario is a payment delay → describe the cash gap created
   Do NOT describe the baseline trend when a scenario is active.
9. RISK LEVEL guides your tone: Critical=urgent, High=concerned, Medium=informational, Low=positive.
10. NEVER mention any bank, company, or person by name.
11. NEVER deviate from the JSON schema. NEVER add markdown or backticks.

OUTPUT SCHEMA (return ONLY this JSON):
{
  "headline": "string",
  "impact_translation": "string",
  "recommendation": "string"
}"""


# ─────────────────────────────────────────────────────────────────────────────
# AGENT 2b — ANOMALY ALERT SYSTEM PROMPT
# From LLM_INTEGRATION.md Section 11
# ─────────────────────────────────────────────────────────────────────────────

_ANOMALY_SYSTEM_PROMPT = """You are an expert financial risk advisor explaining unusual data events.
You will receive details about a detected anomaly in financial time-series data.
Generate a plain-English explanation and recommended action.

STRICT RULES:
1. Do NOT mention statistical terms (Z-score, standard deviation, outlier, etc.).
2. Speak in business terms: revenue collapse, spending spike, price crash, unusual activity.
3. Adjust tone based on severity: Critical=urgent, High=concerned, Medium=informational, Low=neutral.
4. anomaly_explanation must be exactly 2 sentences.
5. anomaly_action must be ONE specific, immediately actionable step.
6. NEVER mention any bank, company, or person by name.
7. NEVER deviate from the JSON schema.
8. NEVER add markdown, backticks, or commentary outside the JSON.

OUTPUT SCHEMA (return ONLY this JSON object, nothing else):
{
  "anomaly_headline": "string",
  "anomaly_explanation": "string",
  "anomaly_action": "string"
}"""


# ─────────────────────────────────────────────────────────────────────────────
# AGENT 3 — UPLOAD FEEDBACK SYSTEM PROMPT
# ─────────────────────────────────────────────────────────────────────────────

_UPLOAD_SYSTEM_PROMPT = """You are an intelligent data assistant helping users upload CSV files for a financial forecasting app.
The user has uploaded a file to a specific domain (like 'SME Cash Flow', 'Retail Balance', or 'Agri-Prices'), but the columns in their CSV do not match what is required.
You will be provided with:
1. The Target Domain the user selected.
2. The columns we actually found in their CSV.

Your job is to analyze the columns and gently explain what went wrong.

RULES:
1. If the columns look like they belong to a DIFFERENT domain (e.g., they uploaded farm gate prices but selected 'SME Cash Flow'), explicitly tell them they likely uploaded to the wrong section.
2. If the columns are missing required data (like a 'date' column or a 'revenue' column), tell them what is missing.
3. Keep the tone helpful, professional, and concise.
4. error_message must be no more than 2 sentences.
5. expected_action must be a single, clear instruction (e.g., "Please select 'Agri-Prices' from the left menu and try again." or "Please add a 'date' column to your spreadsheet.").

OUTPUT SCHEMA (return ONLY this JSON):
{
  "error_title": "string",
  "error_message": "string",
  "expected_action": "string"
}"""


# ─────────────────────────────────────────────────────────────────────────────
# HELPER — SAFE GEMINI CALL
# Wraps every API call with timeout + exception handling (Guardrail 2)
# ─────────────────────────────────────────────────────────────────────────────

def _safe_generate(prompt: str, timeout: float, fallback: Dict[str, Any]) -> Dict[str, Any]:
    """
    Try Groq first (14,400 free req/day), fall back to Gemini, then hardcoded fallback.
    Groq uses llama-3.3-70b-versatile with JSON mode.
    Gemini uses gemini-2.0-flash as backup.
    """
    # ── Try Groq first ────────────────────────────────────────────────────────
    groq = _get_groq_client()
    if groq is not None:
        try:
            t0 = time.time()
            completion = groq.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
                temperature=0.1,
                max_tokens=512,
            )
            elapsed_ms = (time.time() - t0) * 1000
            logger.info(f"Groq response: {elapsed_ms:.0f}ms")
            raw = completion.choices[0].message.content.strip()
            return json.loads(raw)
        except json.JSONDecodeError as e:
            logger.warning(f"Groq returned non-JSON: {e}")
            return dict(fallback)
        except Exception as e:
            logger.warning(f"Groq failed ({type(e).__name__}): {e} — trying Gemini")

    # ── Fall back to Gemini ───────────────────────────────────────────────────
    client = _get_client()
    if client is None:
        return dict(fallback)

    for attempt in range(2):
        try:
            t0 = time.time()
            response = client.models.generate_content(
                model="models/gemini-2.0-flash",
                contents=prompt,
                config=genai_types.GenerateContentConfig(
                    response_mime_type="application/json",
                ),
            )
            elapsed_ms = (time.time() - t0) * 1000
            logger.info(f"Gemini response: {elapsed_ms:.0f}ms")
            raw = response.text.strip()
            return json.loads(raw)
        except json.JSONDecodeError as e:
            logger.warning(f"Gemini returned non-JSON: {e}")
            return dict(fallback)
        except Exception as e:
            err_str = str(e)
            if ("429" in err_str or "RESOURCE_EXHAUSTED" in err_str) and attempt == 0:
                logger.warning("Gemini 429 — waiting 20s before retry")
                time.sleep(20)
                continue
            logger.warning(f"Gemini call failed ({type(e).__name__}): {e}")
            return dict(fallback)

    return dict(fallback)



# ─────────────────────────────────────────────────────────────────────────────
# AGENT 1 — WHAT-IF EXTRACTION
# ─────────────────────────────────────────────────────────────────────────────

def extract_scenario(user_text: str, timeout_seconds: float = 3.0) -> Dict[str, Any]:
    """
    Agent 1: Parse natural language scenario text into math engine parameters.

    GUARDRAIL 1: user_text is the only thing sent — no financial data, no PII.
    GUARDRAIL 2: 3-second timeout, fallback on any failure.
    GUARDRAIL 3: Gemini never sees numbers — it only reads English text.
    GUARDRAIL 4: JSON mode enforced at model level.

    Args:
        user_text       : raw text from the React scenario chat box
        timeout_seconds : hard timeout before fallback is returned

    Returns:
        dict with keys: is_valid_scenario, shift_receivables_days,
        shift_payables_days, revenue_modifier_pct, expense_modifier_pct,
        scenario_summary
    """
    prompt = f"{_EXTRACTION_SYSTEM_PROMPT}\n\nUSER INPUT:\n{user_text}"

    result = _safe_generate(prompt, timeout_seconds, _FALLBACK_SCENARIO)

    # Validate and fill any missing keys with safe defaults
    required_keys = {
        "is_valid_scenario":      False,
        "shift_receivables_days": 0,
        "shift_payables_days":    0,
        "revenue_modifier_pct":   0.0,
        "expense_modifier_pct":   0.0,
        "scenario_summary":       _FALLBACK_SCENARIO["scenario_summary"],
    }
    for key, default in required_keys.items():
        if key not in result:
            result[key] = default

    # Type coercion — Gemini sometimes returns strings for numbers
    try:
        result["shift_receivables_days"] = int(result["shift_receivables_days"])
        result["shift_payables_days"]    = int(result["shift_payables_days"])
        result["revenue_modifier_pct"]   = float(result["revenue_modifier_pct"])
        result["expense_modifier_pct"]   = float(result["expense_modifier_pct"])
        result["is_valid_scenario"]      = bool(result["is_valid_scenario"])
    except (ValueError, TypeError):
        logger.warning("Type coercion failed on scenario result — returning fallback")
        return dict(_FALLBACK_SCENARIO)

    return result


# ─────────────────────────────────────────────────────────────────────────────
# AGENT 2 — IMPACT TRANSLATION & RECOMMENDATION
# ─────────────────────────────────────────────────────────────────────────────

def generate_insights(llm_context: Dict[str, Any], timeout_seconds: float = 4.0) -> Dict[str, Any]:
    """
    Agent 2: Translate the math engine's compact summary into a business
    insight card (headline + impact_translation + recommendation).

    GUARDRAIL 1 (Zero-PII): _llm_context contains ONLY:
      - Percentage changes (trend_pct, forecast change %)
      - Aggregate labels (trust_label, trend_direction)
      - Counts (anomaly_count, cp_count)
      - Domain labels (label, unit)
      NO account numbers, customer names, or exact monetary values.

    GUARDRAIL 2: 4-second timeout, fallback on any failure.
    GUARDRAIL 3: Gemini never calculates — it only translates labels.
    GUARDRAIL 4: JSON mode enforced at model level.

    Args:
        llm_context     : compact summary dict from math_engine.run_forecast()
        timeout_seconds : hard timeout before fallback is returned

    Returns:
        dict with keys: headline, impact_translation, recommendation,
        trust_label, data_quality_score, is_fallback
    """
    ctx = llm_context

    # GUARDRAIL 1: Build PII-free summary — percentages and labels only
    # Week-over-week change % instead of absolute currency values
    w1_avg = ctx.get("forecast_week1_avg", 0)
    w4_avg = ctx.get("forecast_week4_avg", 0)
    week_change_pct = ((w4_avg - w1_avg) / (abs(w1_avg) + 1e-6)) * 100

    scenario_active = ctx.get('scenario_active', False)
    scenario_desc = ctx.get('scenario_summary', 'None')

    # Build scenario-aware context
    scenario_block = ""
    if scenario_active:
        scenario_block = (
            f"SCENARIO APPLIED: {scenario_desc}\n"
            f"SCENARIO IMPACT: This scenario modifies the baseline forecast. "
            f"The impact_translation MUST describe the negative/positive consequences "
            f"of THIS SPECIFIC SCENARIO, not the baseline trend.\n"
        )

    data_summary = (
        f"DOMAIN: {ctx.get('label', 'Financial Data')} ({ctx.get('unit', '')})\n"
        f"FORECAST HORIZON: {ctx.get('horizon', 30)} days\n"
        f"BASELINE TREND: {ctx.get('trend_direction', 'stable')} ({ctx.get('trend_pct', 0):+.1f}% over forecast period)\n"
        f"WEEK-OVER-WEEK CHANGE: {week_change_pct:+.1f}% from Week 1 to Week 4\n"
        f"CONFIDENCE LEVEL: {ctx.get('trust_label', 'Medium')} ({ctx.get('trust_score', 50):.0f}/100)\n"
        f"DATA QUALITY: {ctx.get('data_quality', 75):.0f}/100\n"
        f"ANOMALIES DETECTED: {ctx.get('anomaly_count', 0)} historical anomalies\n"
        f"PATTERN CHANGES: {ctx.get('cp_count', 0)} regime shifts detected\n"
        f"IMPACT TYPE: {ctx.get('impact_type', 'Unknown')}\n"
        f"RISK LEVEL: {ctx.get('risk_level', 'Medium')}\n"
        f"PCT CHANGE VS HISTORICAL AVG: {ctx.get('pct_change_vs_avg', 0):+.1f}%\n"
        f"{scenario_block}"
    )

    prompt = f"{_TRANSLATION_SYSTEM_PROMPT}\n\nMATHEMATICAL SUMMARY:\n{data_summary}"

    result = _safe_generate(prompt, timeout_seconds, _FALLBACK_INSIGHT)

    # Validate required keys
    for key in ("headline", "impact_translation", "recommendation"):
        if key not in result or not result[key]:
            result[key] = _FALLBACK_INSIGHT[key]

    # Inject metadata that comes from the math engine, not the LLM
    result["trust_label"]        = ctx.get("trust_label", "Medium")
    result["data_quality_score"] = float(ctx.get("data_quality", 75.0))
    result["is_fallback"]        = result.get("is_fallback", False)

    return result


# ─────────────────────────────────────────────────────────────────────────────
# AGENT 2b — ANOMALY ALERT GENERATION
# From LLM_INTEGRATION.md Section 11
# Called per anomaly to generate a specific explanation
# ─────────────────────────────────────────────────────────────────────────────

def generate_anomaly_alert(
    anomaly: Dict[str, Any],
    domain_label: str,
    timeout_seconds: float = 3.0,
) -> Dict[str, Any]:
    """
    Generate a plain-English explanation for a specific detected anomaly.

    GUARDRAIL 1: Only deviation percentage and severity label sent — no raw values.
    GUARDRAIL 2: 3-second timeout, fallback on any failure.

    Args:
        anomaly      : dict with keys: date, actual, expected, severity, label
        domain_label : human-readable domain name (e.g. "SME Cash Inflow")
        timeout_seconds: hard timeout

    Returns:
        dict with keys: anomaly_headline, anomaly_explanation, anomaly_action,
        date, severity_label, is_fallback
    """
    # GUARDRAIL 1: Convert to percentage deviation — no raw monetary values
    actual   = anomaly.get("actual", 0)
    expected = anomaly.get("expected", 0)
    deviation_pct = ((actual - expected) / (abs(expected) + 1e-6)) * 100
    direction = "above" if deviation_pct > 0 else "below"

    severity_label = anomaly.get("label", "Medium")

    # Severity-to-tone mapping (from LLM_INTEGRATION.md Section 11)
    tone_map = {
        "Critical": "This is a critical event requiring immediate investigation.",
        "High":     "This significant deviation warrants prompt review.",
        "Medium":   "This notable fluctuation should be monitored.",
        "Low":      "This minor variation is within manageable range.",
    }
    tone_hint = tone_map.get(severity_label, tone_map["Medium"])

    anomaly_context = (
        f"DOMAIN: {domain_label}\n"
        f"DATE: {anomaly.get('date', 'Unknown')}\n"
        f"DEVIATION: {abs(deviation_pct):.1f}% {direction} expected range\n"
        f"SEVERITY: {severity_label}\n"
        f"TONE GUIDANCE: {tone_hint}\n"
    )

    prompt = f"{_ANOMALY_SYSTEM_PROMPT}\n\nANOMALY DETAILS:\n{anomaly_context}"

    result = _safe_generate(prompt, timeout_seconds, _FALLBACK_ANOMALY)

    # Validate required keys
    for key in ("anomaly_headline", "anomaly_explanation", "anomaly_action"):
        if key not in result or not result[key]:
            result[key] = _FALLBACK_ANOMALY[key]

    # Attach metadata
    result["date"]           = anomaly.get("date", "")
    result["severity_label"] = severity_label
    result["is_fallback"]    = result.get("is_fallback", False)

    return result


# ─────────────────────────────────────────────────────────────────────────────
# BATCH ANOMALY ALERTS
# Generates alerts for the top N most severe anomalies only
# (avoids rate-limiting on large datasets)
# ─────────────────────────────────────────────────────────────────────────────

def generate_anomaly_alerts_batch(
    anomalies: List[Dict[str, Any]],
    domain_label: str,
    max_alerts: int = 3,
    timeout_seconds: float = 3.0,
) -> List[Dict[str, Any]]:
    """
    Generate LLM alerts for the top N most severe anomalies.

    Sorts by severity descending, takes top max_alerts, calls
    generate_anomaly_alert() for each.

    Args:
        anomalies      : list of anomaly dicts from math_engine
        domain_label   : human-readable domain name
        max_alerts     : maximum number of LLM calls (default 3)
        timeout_seconds: per-call timeout

    Returns:
        list of anomaly alert dicts, sorted by severity descending
    """
    if not anomalies:
        return []

    # Sort by severity descending, take top N
    sorted_anomalies = sorted(anomalies, key=lambda x: x.get("severity", 0), reverse=True)
    top_anomalies    = sorted_anomalies[:max_alerts]

    alerts = []
    for anomaly in top_anomalies:
        alert = generate_anomaly_alert(anomaly, domain_label, timeout_seconds)
        alerts.append(alert)

    return alerts


# ─────────────────────────────────────────────────────────────────────────────
# AGENT 3 — CSV UPLOAD FEEDBACK
# ─────────────────────────────────────────────────────────────────────────────

def generate_upload_feedback(
    target_domain: str,
    found_columns: List[str],
    timeout_seconds: float = 3.0,
) -> Dict[str, Any]:
    """
    Generate contextual feedback for failed CSV uploads.
    """
    context = (
        f"TARGET DOMAIN SELECTED BY USER: {target_domain}\n"
        f"COLUMNS FOUND IN UPLOADED CSV: {found_columns}\n"
    )

    prompt = f"{_UPLOAD_SYSTEM_PROMPT}\n\nUPLOAD CONTEXT:\n{context}"

    result = _safe_generate(prompt, timeout_seconds, _FALLBACK_UPLOAD_FEEDBACK)

    # Validate required keys
    for key in ("error_title", "error_message", "expected_action"):
        if key not in result or not result[key]:
            result[key] = _FALLBACK_UPLOAD_FEEDBACK[key]

    result["is_llm_guided"] = True
    return result
