/**
 * UncertaintySimulator.tsx
 * The main forecast chart — wired to the real FastAPI backend.
 * Features: blurry conformal bounds, opacity fade, HOPs animation,
 * trust score color, baseline toggle, anomaly markers, scenario branch.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, EyeOff, GitBranch, Loader, AlertTriangle, RefreshCw, Activity } from 'lucide-react';
import { useDomain } from '../../context/DomainContext';
import { api, ChartPoint, ScenarioParams } from '../../../services/api';

interface Props {
  activeScenarios: string[];
  scenarioParams?: ScenarioParams | null;
}

// Trust score → line color
function trustColor(score: number | null): string {
  if (score === null) return '#7C3AED';
  if (score >= 90) return '#10b981';
  if (score >= 70) return '#14b8a6';
  if (score >= 50) return '#f59e0b';
  if (score >= 30) return '#f97316';
  return '#ef4444';
}

// Custom tooltip
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload as ChartPoint;
  const currency = '₹';
  return (
    <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '10px', padding: '12px 16px', fontSize: '12px', fontFamily: 'JetBrains Mono', color: '#e2e8f0', minWidth: '200px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
      <div style={{ color: '#94a3b8', marginBottom: '8px', fontSize: '11px' }}>{label}</div>
      {d.actual != null && <div style={{ color: '#e2e8f0' }}>Actual: <strong>{currency}{d.actual.toLocaleString()}</strong></div>}
      {d.forecast != null && <div style={{ color: '#a78bfa' }}>Forecast: <strong>{currency}{d.forecast.toLocaleString()}</strong></div>}
      {d.upper_bound != null && <div style={{ color: '#64748b', fontSize: '11px' }}>Upper: {currency}{d.upper_bound.toLocaleString()}</div>}
      {d.lower_bound != null && <div style={{ color: '#64748b', fontSize: '11px' }}>Lower: {currency}{d.lower_bound.toLocaleString()}</div>}
      {d.baseline != null && <div style={{ color: '#94a3b8', fontSize: '11px' }}>Baseline: {currency}{d.baseline.toLocaleString()}</div>}
      {d.trust_score != null && (
        <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #334155', color: trustColor(d.trust_score) }}>
          Trust: {d.trust_score}/100
        </div>
      )}
      {d.is_anomaly === 1 && <div style={{ color: '#ef4444', marginTop: '4px' }}>⚠ Anomaly detected</div>}
      {d.is_changepoint === 1 && <div style={{ color: '#f59e0b', marginTop: '4px' }}>📍 Regime change</div>}
    </div>
  );
};

const UncertaintySimulator: React.FC<Props> = ({ activeScenarios, scenarioParams }) => {
  const { activeDomainId, setForecastData, setIsLoading, setError } = useDomain();
  const [localData, setLocalData] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showBaseline, setShowBaseline] = useState(true);
  const [horizon, setHorizon] = useState(30);
  const [confidence, setConfidence] = useState(0.90);
  const [hopIndex, setHopIndex] = useState(0);
  const [hops, setHops] = useState<number[][]>([]);
  const [showHops, setShowHops] = useState(false);
  const hopTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchForecast = useCallback(async () => {
    setLoading(true);
    setErr(null);
    setIsLoading(true);
    try {
      const res = await api.forecast(
        activeDomainId,
        horizon,
        confidence,
        showBaseline,
        scenarioParams ?? undefined,
      );
      // Only show last 60 historical + all future points for performance
      const hist = res.chart_data.filter(p => p.actual != null).slice(-60);
      const future = res.chart_data.filter(p => p.forecast != null);
      setLocalData([...hist, ...future]);
      setHops(res.hops ?? []);
      setForecastData(res);
    } catch (e: any) {
      const msg = e.message ?? 'Failed to fetch forecast';
      setErr(msg);
      setError(msg);
    } finally {
      setLoading(false);
      setIsLoading(false);
    }
  }, [activeDomainId, horizon, confidence, showBaseline, scenarioParams, setForecastData, setIsLoading, setError]);

  // Fetch on mount and when domain/params change — debounced 800ms
  useEffect(() => {
    const timer = setTimeout(() => { fetchForecast(); }, 800);
    return () => clearTimeout(timer);
  }, [fetchForecast]);

  // HOPs animation
  useEffect(() => {
    if (showHops && hops.length > 0) {
      hopTimer.current = setInterval(() => {
        setHopIndex(i => (i + 1) % hops.length);
      }, 300);
    } else {
      if (hopTimer.current) clearInterval(hopTimer.current);
    }
    return () => { if (hopTimer.current) clearInterval(hopTimer.current); };
  }, [showHops, hops]);

  // Build chart data with current HOP overlay
  const chartData = React.useMemo(() => {
    if (!showHops || hops.length === 0) return localData;
    const futurePoints = localData.filter(p => p.forecast != null);
    const histPoints = localData.filter(p => p.actual != null);
    const currentHop = hops[hopIndex] ?? [];
    const withHop = futurePoints.map((p, i) => ({
      ...p,
      hop_path: currentHop[i] ?? null,
    }));
    return [...histPoints, ...withHop];
  }, [localData, showHops, hops, hopIndex]);

  // Today marker
  const todayIdx = localData.findIndex(p => p.forecast != null);
  const todayLabel = todayIdx > 0 ? localData[todayIdx - 1]?.date : undefined;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)', padding: '16px 20px', gap: '12px' }}>

      {/* Controls bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        {/* Horizon */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono', whiteSpace: 'nowrap' }}>Horizon: {horizon}d</span>
          <input type="range" min={7} max={90} value={horizon} onChange={e => setHorizon(+e.target.value)}
            style={{ width: '80px', accentColor: '#7C3AED', cursor: 'pointer' }} />
        </div>

        {/* Confidence */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono', whiteSpace: 'nowrap' }}>Conf: {(confidence * 100).toFixed(0)}%</span>
          <input type="range" min={50} max={99} value={confidence * 100} onChange={e => setConfidence(+e.target.value / 100)}
            style={{ width: '70px', accentColor: '#7C3AED', cursor: 'pointer' }} />
        </div>

        {/* Baseline toggle */}
        <button
          onClick={() => setShowBaseline(v => !v)}
          style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '6px', border: `1px solid ${showBaseline ? 'rgba(124,58,237,0.3)' : 'var(--border-light)'}`, background: showBaseline ? 'rgba(124,58,237,0.08)' : 'var(--bg-panel)', color: showBaseline ? '#7C3AED' : '#9CA3AF', cursor: 'pointer', fontSize: '11px', fontFamily: 'JetBrains Mono', transition: 'all 0.15s' }}
        >
          {showBaseline ? <Eye size={12} /> : <EyeOff size={12} />}
          Baseline
        </button>

        {/* HOPs toggle */}
        <button
          onClick={() => setShowHops(v => !v)}
          style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '6px', border: `1px solid ${showHops ? 'rgba(236,72,153,0.3)' : 'var(--border-light)'}`, background: showHops ? 'rgba(236,72,153,0.08)' : 'var(--bg-panel)', color: showHops ? '#EC4899' : '#9CA3AF', cursor: 'pointer', fontSize: '11px', fontFamily: 'JetBrains Mono', transition: 'all 0.15s' }}
        >
          <Activity size={12} />
          HOPs {showHops ? 'ON' : 'OFF'}
        </button>

        {/* Scenario indicator */}
        {activeScenarios.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '6px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.3)', fontSize: '11px', color: '#D97706', fontFamily: 'JetBrains Mono' }}>
            <GitBranch size={12} />
            {activeScenarios.length} scenario{activeScenarios.length > 1 ? 's' : ''} active
          </div>
        )}

        {/* Refresh */}
        <button
          onClick={fetchForecast}
          disabled={loading}
          style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '6px', border: '1px solid var(--border-light)', background: 'var(--bg-panel)', color: 'var(--text-muted)', cursor: loading ? 'not-allowed' : 'pointer', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
        >
          <RefreshCw size={12} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {/* Chart */}
      <div style={{ flex: 1, background: 'var(--bg-panel)', borderRadius: '12px', border: '1px solid var(--border-light)', padding: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', position: 'relative', minHeight: 0 }}>
        <AnimatePresence>
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ position: 'absolute', inset: 0, background: 'var(--bg-panel-trans)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10, borderRadius: '12px', gap: '10px', flexDirection: 'column' }}>
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                <Loader size={28} color="#7C3AED" />
              </motion.div>
              <span style={{ fontSize: '13px', color: '#7C3AED', fontFamily: 'JetBrains Mono' }}>Running ensemble forecast…</span>
            </motion.div>
          )}
        </AnimatePresence>

        {err && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', marginBottom: '12px', fontSize: '12px', color: '#DC2626', fontFamily: 'JetBrains Mono' }}>
            <AlertTriangle size={14} />
            {err} — Is the backend running? (uvicorn main:app --port 8000)
          </div>
        )}

        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
            <defs>
              <linearGradient id="boundsGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.03} />
              </linearGradient>
              <linearGradient id="forecastGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity={1} />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.15} />
              </linearGradient>
              <linearGradient id="hopGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#EC4899" stopOpacity={0.7} />
                <stop offset="100%" stopColor="#EC4899" stopOpacity={0.1} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }} minTickGap={40} />
            <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} width={48} />
            <Tooltip content={<CustomTooltip />} />

            {todayLabel && (
              <ReferenceLine x={todayLabel} stroke="#EF4444" strokeDasharray="4 3" strokeWidth={1.5}
                label={{ value: 'TODAY', position: 'top', fill: '#EF4444', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
            )}

            {/* Conformal bounds — blurry fill */}
            <Area type="monotone" dataKey="upper_bound" stroke="none" fill="url(#boundsGrad)" connectNulls />
            <Area type="monotone" dataKey="lower_bound" stroke="none" fill="var(--bg-panel)" connectNulls />

            {/* Baseline (seasonal naive) */}
            {showBaseline && (
              <Line type="monotone" dataKey="baseline" stroke="#94a3b8" strokeWidth={1.5}
                strokeDasharray="6 4" dot={false} connectNulls
                name="Baseline (Seasonal Naïve)" />
            )}

            {/* MA forecast */}
            <Line type="monotone" dataKey="ma_forecast" stroke="#64748b" strokeWidth={1}
              strokeDasharray="3 3" dot={false} connectNulls name="Moving Average" />

            {/* LR forecast */}
            <Line type="monotone" dataKey="lr_forecast" stroke="#3b82f6" strokeWidth={1}
              strokeDasharray="3 3" dot={false} connectNulls name="Linear Regression" />

            {/* HOPs path */}
            {showHops && (
              <Line type="monotone" dataKey="hop_path" stroke="url(#hopGrad)" strokeWidth={1.5}
                dot={false} connectNulls name="HOP Path" />
            )}

            {/* Primary HW forecast — fading opacity */}
            <Line type="monotone" dataKey="forecast" stroke="url(#forecastGrad)" strokeWidth={2.5}
              dot={false} connectNulls name="AI Forecast (HW)"
              activeDot={{ r: 5, fill: '#7C3AED', stroke: '#fff', strokeWidth: 2 }} />

            {/* Historical actual */}
            <Line type="monotone" dataKey="actual" stroke="var(--text-main)" strokeWidth={2}
              dot={(props: any) => {
                const { cx, cy, payload } = props;
                if (payload.is_anomaly === 1) {
                  return <circle key={`anom-${cx}`} cx={cx} cy={cy} r={5} fill="#ef4444" stroke="#fff" strokeWidth={1.5} />;
                }
                if (payload.is_changepoint === 1) {
                  return <circle key={`cp-${cx}`} cx={cx} cy={cy} r={5} fill="#f59e0b" stroke="#fff" strokeWidth={1.5} />;
                }
                return <circle key={`dot-${cx}`} cx={cx} cy={cy} r={2} fill="var(--text-main)" />;
              }}
              connectNulls name="Actual" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', paddingLeft: '4px' }}>
        {[
          { color: 'var(--text-main)', label: 'Actual', dash: false },
          { color: '#7C3AED', label: 'AI Forecast (HW)', dash: false },
          { color: '#94a3b8', label: 'Baseline', dash: true },
          { color: '#3b82f6', label: 'Linear Trend', dash: true },
          { color: '#64748b', label: 'Moving Avg', dash: true },
          { color: '#ef4444', label: '● Anomaly', dash: false },
          { color: '#f59e0b', label: '● Change Point', dash: false },
        ].map(({ color, label, dash }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <div style={{ width: '18px', height: '2px', background: color, borderRadius: '1px', borderTop: dash ? `2px dashed ${color}` : undefined, opacity: dash ? 0.7 : 1 }} />
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{label}</span>
          </div>
        ))}
      </div>

      <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default UncertaintySimulator;
