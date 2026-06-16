import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, TrendingDown, CheckCircle, AlertTriangle, BarChart2, Zap, Loader } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  Tooltip,
} from 'recharts';
import { useDomain } from '../../context/DomainContext';
import { api } from '../../../services/api';

// Domain-specific configs
const domainDigestData = {
  'SME Cash Flow': {
    title: 'SME Cash Flow',
    generatedAt: '09 Apr 2026 · 14:32 IST',
    kpis: [
      { label: 'Overall Trust Score', value: '82/100', sub: 'High Model Agreement', color: '#059669', bg: 'rgba(5,150,105,0.07)', border: 'rgba(5,150,105,0.2)', icon: <CheckCircle size={18} color="#059669" /> },
      { label: 'Headline Alert', value: 'Week 3 Crunch', sub: 'Projected Liquidity Risk', color: '#D97706', bg: 'rgba(217,119,6,0.07)', border: 'rgba(217,119,6,0.2)', icon: <AlertTriangle size={18} color="#D97706" /> },
      { label: 'Data Quality', value: 'Clean', sub: 'No missing historical inputs', color: '#2563EB', bg: 'rgba(37,99,235,0.07)', border: 'rgba(37,99,235,0.2)', icon: <BarChart2 size={18} color="#2563EB" /> },
    ],
    sparkData: [
      { v: 15200 }, { v: 15450 }, { v: 15100 }, { v: 14900 }, { v: 14600 },
      { v: 14200 }, { v: 13900 }, { v: 13600 }, { v: 13200 }, { v: 12900 },
      { v: 12500 }, { v: 12100 }, { v: 11800 }, { v: 11400 },
    ],
    impact: { headline: 'Downward Trajectory Detected', body: 'Your projected revenue shows a <amber>15% downward trajectory</amber> over the next 14 days, creating a temporary cash valley in Week 3. At current velocity, your liquid buffer will drop to approximately <red>₹11,400</red> — below the recommended operating threshold.' },
    rec: { headline: 'Recommended Action', body: 'Consider <purple>delaying non-essential supplier payments by 10–14 days</purple> or accessing your revolving credit facility to build a buffer ahead of Week 3.', chips: ['Delay Payables: +10 Days', 'Access Credit Line'] },
    sparkLabel: '14-day conformal prediction · Progressive opacity rendering',
    unit: '₹',
  },
  'Retail Balance': {
    title: 'Retail Balance',
    generatedAt: '09 Apr 2026 · 14:32 IST',
    kpis: [
      { label: 'Overall Trust Score', value: '76/100', sub: 'Good Model Agreement', color: '#059669', bg: 'rgba(5,150,105,0.07)', border: 'rgba(5,150,105,0.2)', icon: <CheckCircle size={18} color="#059669" /> },
      { label: 'Headline Alert', value: 'Weekend Dip', sub: 'Seasonal Balance Drop', color: '#D97706', bg: 'rgba(217,119,6,0.07)', border: 'rgba(217,119,6,0.2)', icon: <AlertTriangle size={18} color="#D97706" /> },
      { label: 'Data Quality', value: 'Clean', sub: 'Full 30-day history loaded', color: '#2563EB', bg: 'rgba(37,99,235,0.07)', border: 'rgba(37,99,235,0.2)', icon: <BarChart2 size={18} color="#2563EB" /> },
    ],
    sparkData: [
      { v: 85000 }, { v: 87200 }, { v: 82400 }, { v: 79800 }, { v: 88500 },
      { v: 91200 }, { v: 84600 }, { v: 78900 }, { v: 83200 }, { v: 89400 },
      { v: 92100 }, { v: 85700 }, { v: 79300 }, { v: 76800 },
    ],
    impact: { headline: 'Weekend Seasonality Pattern', body: 'Retail account balance shows a <amber>recurring 8–12% dip on weekends</amber> due to higher operational costs and delayed settlement. Next weekend is projected to bring the balance close to the <red>₹74,000</red> threshold — the minimum required for upcoming direct debit obligations.' },
    rec: { headline: 'Recommended Action', body: 'Schedule <purple>large incoming transfers to arrive by Friday</purple> to cushion the weekend dip. Consider a short-term overdraft facility as a safety buffer.', chips: ['Pre-fund by Friday', 'Set Balance Alert: ₹75k'] },
    sparkLabel: '14-day retail balance forecast · Seasonal pattern detected',
    unit: '₹',
  },
  'Agri-Prices': {
    title: 'Agri-Prices',
    generatedAt: '09 Apr 2026 · 14:32 IST',
    kpis: [
      { label: 'Overall Trust Score', value: '71/100', sub: 'Moderate Model Agreement', color: '#D97706', bg: 'rgba(217,119,6,0.07)', border: 'rgba(217,119,6,0.2)', icon: <CheckCircle size={18} color="#D97706" /> },
      { label: 'Headline Alert', value: 'Price Surge', sub: 'Post-Harvest Spike Risk', color: '#DC2626', bg: 'rgba(220,38,38,0.07)', border: 'rgba(220,38,38,0.2)', icon: <AlertTriangle size={18} color="#DC2626" /> },
      { label: 'Data Quality', value: 'Good', sub: 'Minor gaps interpolated', color: '#2563EB', bg: 'rgba(37,99,235,0.07)', border: 'rgba(37,99,235,0.2)', icon: <BarChart2 size={18} color="#2563EB" /> },
    ],
    sparkData: [
      { v: 8500 }, { v: 8620 }, { v: 8480 }, { v: 8750 }, { v: 9100 },
      { v: 9350 }, { v: 9200 }, { v: 9480 }, { v: 9650 }, { v: 9800 },
      { v: 10100 }, { v: 10350 }, { v: 10200 }, { v: 10600 },
    ],
    impact: { headline: 'Post-Harvest Price Surge Incoming', body: 'Wheat prices show a <amber>25% upward trajectory</amber> consistent with post-harvest hoarding patterns seen in prior years. The conformal model predicts prices reaching <red>₹10,600/quintal</red> within 14 days — significantly above the seasonal average.' },
    rec: { headline: 'Recommended Action', body: 'Consider <purple>forward contracting 40–60% of expected output</purple> at current prices to lock in margins before the surge peaks and reverses.', chips: ['Forward Contract: 40%', 'Set Price Alert: ₹10.5k/q'] },
    sparkLabel: '14-day commodity price forecast · Harvest seasonality applied',
    unit: '₹',
  },
};

const DigestView: React.FC = () => {
  const navigate = useNavigate();
  const { activeDomain, activeDomainId, forecastData, setForecastData, isLoading, setIsLoading, uploadVersion } = useDomain();
  
  // Fetch forecast data on mount or when domain changes
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const res = await api.forecast(activeDomainId, 14, 0.90, false);
        setForecastData(res);
      } catch (err) {
        console.error('Failed to fetch forecast:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [activeDomainId, uploadVersion, setForecastData, setIsLoading]);

  // Use real data if available, otherwise fallback to static data
  const data = forecastData ? {
    title: activeDomain,
    generatedAt: new Date().toLocaleString('en-IN', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit',
      timeZone: 'Asia/Kolkata'
    }),
    kpis: [
      { 
        label: 'Overall Trust Score', 
        value: `${forecastData.meta.avg_trust_score}/100`, 
        sub: (forecastData.meta.avg_trust_score as number) >= 80 ? 'High Model Agreement' : (forecastData.meta.avg_trust_score as number) >= 60 ? 'Good Model Agreement' : 'Moderate Model Agreement',
        color: (forecastData.meta.avg_trust_score as number) >= 80 ? '#059669' : (forecastData.meta.avg_trust_score as number) >= 60 ? '#D97706' : '#DC2626',
        bg: (forecastData.meta.avg_trust_score as number) >= 80 ? 'rgba(5,150,105,0.07)' : (forecastData.meta.avg_trust_score as number) >= 60 ? 'rgba(217,119,6,0.07)' : 'rgba(220,38,38,0.07)',
        border: (forecastData.meta.avg_trust_score as number) >= 80 ? 'rgba(5,150,105,0.2)' : (forecastData.meta.avg_trust_score as number) >= 60 ? 'rgba(217,119,6,0.2)' : 'rgba(220,38,38,0.2)',
        icon: <CheckCircle size={18} color={(forecastData.meta.avg_trust_score as number) >= 80 ? '#059669' : (forecastData.meta.avg_trust_score as number) >= 60 ? '#D97706' : '#DC2626'} />
      },
      { 
        label: 'Headline Alert', 
        value: forecastData.anomaly_alerts?.[0]?.anomaly_headline || 'No Alerts', 
        sub: forecastData.anomaly_alerts?.[0]?.severity_label || 'All Clear',
        color: '#D97706', 
        bg: 'rgba(217,119,6,0.07)', 
        border: 'rgba(217,119,6,0.2)', 
        icon: <AlertTriangle size={18} color="#D97706" /> 
      },
      { 
        label: 'Data Quality', 
        value: (forecastData.data_quality.score as number) >= 90 ? 'Excellent' : (forecastData.data_quality.score as number) >= 70 ? 'Good' : 'Fair',
        sub: `${forecastData.meta.series_length} data points`,
        color: '#2563EB', 
        bg: 'rgba(37,99,235,0.07)', 
        border: 'rgba(37,99,235,0.2)', 
        icon: <BarChart2 size={18} color="#2563EB" /> 
      },
    ],
    sparkData: forecastData.chart_data
      .filter(p => p.forecast != null)
      .slice(0, 14)
      .map(p => ({ v: p.forecast })),
    impact: { 
      headline: forecastData.insights.headline || 'Analysis Complete',
      body: forecastData.insights.impact_translation || 'Forecast generated successfully.'
    },
    rec: { 
      headline: 'Recommended Action',
      body: forecastData.insights.recommendation || 'Review the detailed dashboard for more insights.',
      chips: [] as string[]
    },
    sparkLabel: `14-day conformal prediction · ${forecastData.meta.elapsed_ms}ms`,
    unit: '₹',
  } : domainDigestData[activeDomain];

  if (isLoading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-page)' }}>
        <div style={{ textAlign: 'center' }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
            style={{ display: 'inline-block', margin: '0 auto 12px' }}
          >
            <Loader size={32} color="#7C3AED" />
          </motion.div>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>Generating insights...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'auto', background: 'var(--bg-page)' }}>
      {/* Header */}
      <div style={{ padding: '18px 32px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-panel-trans)', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 8px rgba(0,0,0,0.04)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.01em' }}>Executive Digest</h1>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>5-Second Summary · {data.title}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: '#9CA3AF', fontFamily: 'JetBrains Mono' }}>Generated: {data.generatedAt}</span>
        </div>
      </div>

      <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '900px', width: '100%', margin: '0 auto', flex: 1 }}>

        {/* KPI Cards */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
          {data.kpis.map((kpi, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              style={{ background: kpi.bg, border: `1px solid ${kpi.border}`, borderRadius: '14px', padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{kpi.label}</span>
                {kpi.icon}
              </div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: kpi.color, fontFamily: 'Space Grotesk, sans-serif', lineHeight: 1.1, marginBottom: '5px' }}>{kpi.value}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{kpi.sub}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Impact & Recommendation */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          {/* Impact */}
          <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '22px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <TrendingDown size={16} color="#D97706" />
              <span style={{ fontSize: '11px', color: '#D97706', fontFamily: 'JetBrains Mono', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Business Impact</span>
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', marginBottom: '10px' }}>{data.impact.headline}</div>
            <p style={{ margin: 0, fontSize: '13px', color: '#374151', lineHeight: '1.7' }}>
              {data.impact.body.replace(/<[^>]+>/g, '').split('amber').join('').split('red').join('').split('purple').join('')}
            </p>
          </div>

          {/* Recommendation */}
          <div style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.18)', borderRadius: '14px', padding: '22px', boxShadow: '0 2px 10px rgba(124,58,237,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Zap size={15} color="#7C3AED" />
              <span style={{ fontSize: '11px', color: '#7C3AED', fontFamily: 'JetBrains Mono', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{data.rec.headline}</span>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#374151', lineHeight: '1.7' }}>
              {data.rec.body.replace(/<[^>]+>/g, '').split('purple').join('')}
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {data.rec.chips.map((chip, i) => (
                <span key={i} style={{ fontSize: '11px', color: '#7C3AED', background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.2)', padding: '4px 10px', borderRadius: '6px', fontFamily: 'JetBrains Mono' }}>{chip}</span>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Sparkline Teaser */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.5 }} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '22px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#9CA3AF', fontFamily: 'JetBrains Mono', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>Forecast Trend Preview</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{data.sparkLabel}</div>
            </div>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <div style={{ width: '20px', height: '2px', background: 'var(--text-main)', borderRadius: '1px' }} />
                <span style={{ fontSize: '10px', color: '#9CA3AF', fontFamily: 'JetBrains Mono' }}>Actual</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <div style={{ width: '20px', height: '2px', background: 'linear-gradient(to right, #7C3AED, rgba(124,58,237,0.2))', borderRadius: '1px' }} />
                <span style={{ fontSize: '10px', color: '#9CA3AF', fontFamily: 'JetBrains Mono' }}>AI Forecast</span>
              </div>
            </div>
          </div>
          <div style={{ height: '100px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.sparkData} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                <Tooltip
                  contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '8px', color: 'var(--text-main)', fontSize: '11px', fontFamily: 'JetBrains Mono', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
                  formatter={(val: number) => [`${data.unit}${val.toLocaleString()}`, 'Value']}
                  labelStyle={{ color: 'var(--text-muted)' }}
                />
                <Line type="monotone" dataKey="v" stroke="#7C3AED" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.5 }} style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={() => navigate('/app/drop')}
            style={{ padding: '11px 20px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-panel)', color: 'var(--text-sub)', cursor: 'pointer', fontFamily: 'Space Grotesk, sans-serif', fontSize: '13px', fontWeight: 500, transition: 'all 0.15s', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'; e.currentTarget.style.color = '#7C3AED'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.color = 'var(--text-sub)'; }}
          >
            ← Upload New Data
          </button>
          <motion.button
            onClick={() => navigate('/app/dashboard')}
            whileHover={{ scale: 1.03, boxShadow: '0 6px 30px rgba(124,58,237,0.35)' }}
            whileTap={{ scale: 0.98 }}
            style={{ padding: '11px 24px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Space Grotesk, sans-serif', fontSize: '14px', fontWeight: 600, boxShadow: '0 0 24px rgba(124,58,237,0.25)' }}
          >
            Open Interactive Dashboard <ArrowRight size={15} />
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
};

export default DigestView;
