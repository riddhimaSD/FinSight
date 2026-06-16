/**
 * api.ts — OmniSight Frontend API Service
 *
 * Dev:        calls go through Vite proxy  /api → http://localhost:8000/api
 * Production: calls go to VITE_API_URL env var (your deployed backend URL)
 */

// Backend base URL — set VITE_API_URL in Vercel env vars to your Railway/Render URL
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

// ─── Types matching backend schemas.py ───────────────────────────────────────

export interface ChartPoint {
  date: string;
  actual: number | null;
  forecast: number | null;
  upper_bound: number | null;
  lower_bound: number | null;
  baseline: number | null;
  ma_forecast: number | null;
  lr_forecast: number | null;
  trust_score: number | null;
  opacity: number | null;
  is_anomaly: number | null;
  is_changepoint: number | null;
}

export interface AnomalyDetail {
  date: string;
  actual: number;
  expected: number;
  severity: number;
  label: 'Critical' | 'High' | 'Medium' | 'Low';
}

export interface AnomalyAlert {
  date: string;
  severity_label: string;
  anomaly_headline: string;
  anomaly_explanation: string;
  anomaly_action: string;
  is_fallback: boolean;
}

export interface PatternChange {
  date: string;
  cusum_value: number;
  description: string;
}

export interface ImpactInsight {
  headline: string;
  impact_translation: string;
  recommendation: string;
  trust_label: string;
  data_quality_score: number;
  is_fallback: boolean;
}

export interface ImpactSummary {
  impact_type: string;
  impact_detail: string;
  risk_level: 'Critical' | 'High' | 'Medium' | 'Low';
  pct_change_vs_avg: number;
  forecast_mean: number;
  forecast_min: number;
  forecast_max: number;
  historical_mean: number;
  currency: string;
}

export interface DataQualityBreakdown {
  score: number;
  completeness: number;
  missing_count: number;
  missing_pct: number;
  outlier_count: number;
  outlier_pct: number;
  noise_level: string;
  stability: number;
  total_rows: number;
}

export interface ForecastResponse {
  domain: string;
  horizon_days: number;
  chart_data: ChartPoint[];
  anomalies: AnomalyDetail[];
  anomaly_alerts: AnomalyAlert[];
  pattern_changes: PatternChange[];
  hops: number[][];
  impact_summary: ImpactSummary;
  data_quality: DataQualityBreakdown;
  insights: ImpactInsight;
  scenario_active: boolean;
  scenario_summary: string;
  meta: Record<string, unknown>;
}

export interface ScenarioParams {
  payment_delay_days: number;
  revenue_modifier_pct: number;
  expense_modifier_pct: number;
  scenario_summary: string;
}

export interface ScenarioParseResult {
  is_valid_scenario: boolean;
  shift_receivables_days: number;
  shift_payables_days: number;
  revenue_modifier_pct: number;
  expense_modifier_pct: number;
  scenario_summary: string;
}

export interface UploadFeedback {
  error_title: string;
  error_message: string;
  expected_action: string;
  is_llm_guided: boolean;
}

export type DomainId = 'sme_revenue' | 'bank_transactions' | 'agri_prices';

// ─── Domain mapping from UI labels to API ids ────────────────────────────────

export const DOMAIN_MAP: Record<string, DomainId> = {
  'SME Cash Flow': 'sme_revenue',
  'Retail Balance': 'bank_transactions',
  'Agri-Prices': 'agri_prices',
};

export const DOMAIN_LABELS: Record<DomainId, string> = {
  sme_revenue: 'SME Cash Flow',
  bank_transactions: 'Retail Balance',
  agri_prices: 'Agri-Prices',
};

// ─── Core fetch helper ────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = API_BASE ? `${API_BASE}${path}` : path;   // prod: full URL, dev: relative (proxy)
  
  const headers: HeadersInit = {};
  if (!(options?.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  
  // Attach session ID to keep user data isolated
  let sid = localStorage.getItem('finsight_session_id');
  if (!sid) {
    sid = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('finsight_session_id', sid);
  }
  headers['x-session-id'] = sid;

  const res = await fetch(url, {
    ...options,
    headers: { ...headers, ...(options?.headers || {}) },
  });
  if (!res.ok) {
    const errText = await res.text();
    try {
      const errObj = JSON.parse(errText);
      if (errObj && errObj.detail && errObj.detail.is_llm_guided) {
        return Promise.reject(errObj.detail);
      }
    } catch (e) {
      // Not JSON or missing detail, fallback to generic error
    }
    throw new Error(`API ${res.status}: ${errText}`);
  }
  return res.json() as Promise<T>;
}

// ─── API calls ────────────────────────────────────────────────────────────────

export const api = {
  /** Health check */
  health: () => apiFetch<{ status: string; loaded_domains: string[] }>('/api/health'),

  /** LLM status */
  llmStatus: () =>
    apiFetch<{ llm_available: boolean; api_key_set: boolean; model_name: string }>('/api/llm/status'),

  /** Full ensemble forecast */
  forecast: (
    domain: DomainId,
    horizonDays = 30,
    confidenceLevel = 0.9,
    showBaseline = true,
    scenario?: ScenarioParams,
  ) =>
    apiFetch<ForecastResponse>('/api/forecast', {
      method: 'POST',
      body: JSON.stringify({
        domain,
        horizon_days: horizonDays,
        confidence_level: confidenceLevel,
        show_baseline: showBaseline,
        scenario: scenario ?? null,
      }),
    }),

  /** Parse natural language scenario */
  parseScenario: (userText: string, domain: DomainId) =>
    apiFetch<ScenarioParseResult>('/api/scenario/parse', {
      method: 'POST',
      body: JSON.stringify({ user_text: userText, domain }),
    }),

  /** Explain a specific anomaly */
  explainAnomaly: (anomaly: AnomalyDetail, domain: DomainId) =>
    apiFetch<AnomalyAlert>('/api/anomaly/explain', {
      method: 'POST',
      body: JSON.stringify({ ...anomaly, domain }),
    }),

  /** Upload Custom CSV Data */
  uploadData: (file: File, domain: DomainId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('domain', domain);
    return apiFetch<{ status: string; rows: number }>('/api/upload', {
      method: 'POST',
      body: formData,
    });
  },
};
