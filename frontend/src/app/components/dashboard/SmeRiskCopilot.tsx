/**
 * SmeRiskCopilot.tsx
 * Right-panel AI copilot — wired to the real FastAPI backend.
 * Agent 1 parses NL → scenario params → triggers chart re-forecast.
 * Agent 2 insight card, anomaly alerts, data quality, impact summary.
 */
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Zap, AlertTriangle, CheckCircle, TrendingDown, TrendingUp,
  Shield, Activity, X, Send, Loader, BarChart2, Database,
} from 'lucide-react';
import { useDomain } from '../../context/DomainContext';
import { api, ScenarioParams, ScenarioParseResult } from '../../../services/api';

interface Props {
  onScenarioApply: (tag: string, params: ScenarioParams) => void;
  onScenarioRemove: (tag: string) => void;
  activeScenarios: string[];
}

interface ChatMsg {
  id: number;
  type: 'user' | 'ai' | 'error';
  text?: string;
  headline?: string;
  impact?: string;
  recommendation?: string;
  trustScore?: number;
  trustLabel?: string;
  isFallback?: boolean;
}

const QUICK_CHIPS = [
  { label: '15-Day Payment Delay', text: 'Delay supplier payments by 15 days' },
  { label: '−20% Revenue', text: 'Revenue drops by 20% next month' },
  { label: 'Cut Costs 10%', text: 'Reduce expenses by 10%' },
  { label: 'Customers Pay Late 10d', text: 'Customers pay 10 days late' },
  { label: '10-Day Lockdown', text: 'What if a 10 day lockdown occurs' },
  { label: 'Demand Surge +30%', text: 'Demand increases by 30%' },
];

function trustColor(score: number) {
  if (score >= 90) return '#10b981';
  if (score >= 70) return '#14b8a6';
  if (score >= 50) return '#f59e0b';
  if (score >= 30) return '#f97316';
  return '#ef4444';
}

const SmeRiskCopilot: React.FC<Props> = ({ onScenarioApply, onScenarioRemove, activeScenarios }) => {
  const { activeDomainId, forecastData } = useDomain();
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'copilot' | 'insights' | 'quality'>('copilot');
  const [chatHistory, setChatHistory] = useState<ChatMsg[]>([
    {
      id: 1, type: 'ai',
      headline: 'Copilot Ready',
      impact: 'Type a what-if scenario below or click a quick chip to simulate a stress test. The forecast chart will update in real time.',
      recommendation: 'Try: "What if sales drop 20%?" or "Delay payments 15 days"',
      trustScore: 88,
      trustLabel: 'High',
    },
  ]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isProcessing]);

  // When forecastData arrives, inject the AI insight card
  useEffect(() => {
    if (!forecastData) return;
    const ins = forecastData.insights;
    setChatHistory(prev => {
      // Replace last ai card if it's a forecast update, else append
      const last = prev[prev.length - 1];
      const newCard: ChatMsg = {
        id: Date.now(),
        type: 'ai',
        headline: ins.headline,
        impact: ins.impact_translation,
        recommendation: ins.recommendation,
        trustScore: forecastData.meta.avg_trust_score as number,
        trustLabel: ins.trust_label,
        isFallback: ins.is_fallback,
      };
      if (last?.type === 'ai' && !last.text) {
        return [...prev.slice(0, -1), newCard];
      }
      return [...prev, newCard];
    });
  }, [forecastData]);

  const handleSend = async (textOverride?: string) => {
    const text = textOverride ?? inputText;
    if (!text.trim() || isProcessing) return;

    setChatHistory(prev => [...prev, { id: Date.now(), type: 'user', text }]);
    setInputText('');
    setIsProcessing(true);

    try {
      // Agent 1: parse NL → scenario params
      const parsed: ScenarioParseResult = await api.parseScenario(text, activeDomainId);

      if (!parsed.is_valid_scenario) {
        setChatHistory(prev => [...prev, {
          id: Date.now(), type: 'error',
          text: `Could not map "${text}" to financial parameters. Try being more specific, e.g. "revenue drops 20%", "delay payments 15 days", or "costs increase 10%".`,
        }]);
        setIsProcessing(false);
        return;
      }

      // Build scenario params for the chart
      const params: ScenarioParams = {
        payment_delay_days: parsed.shift_receivables_days || parsed.shift_payables_days,
        revenue_modifier_pct: parsed.revenue_modifier_pct,
        expense_modifier_pct: parsed.expense_modifier_pct,
        scenario_summary: parsed.scenario_summary,
      };

      const tag = parsed.scenario_summary.slice(0, 40);
      onScenarioApply(tag, params);

      setChatHistory(prev => [...prev, {
        id: Date.now(), type: 'ai',
        headline: 'Scenario Applied',
        impact: parsed.scenario_summary,
        recommendation: 'Chart is recalculating with the new scenario. See the updated forecast and trust score.',
        trustScore: 65,
        trustLabel: 'Medium',
      }]);
    } catch (e: any) {
      setChatHistory(prev => [...prev, {
        id: Date.now(), type: 'error',
        text: `Error: ${e.message}. Is the backend running?`,
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const insights = forecastData?.insights;
  const impact = forecastData?.impact_summary;
  const dq = forecastData?.data_quality;
  const anomalyAlerts = forecastData?.anomaly_alerts ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-panel)', fontFamily: 'Inter, sans-serif' }}>

      {/* Header */}
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-light)', background: 'var(--bg-panel-trans)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.5)' }} />
          <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>AI Risk Copilot</span>
          {forecastData && (
            <span style={{ marginLeft: 'auto', fontSize: '10px', color: '#7C3AED', background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.2)', padding: '2px 7px', borderRadius: '10px', fontFamily: 'JetBrains Mono' }}>
              Trust: {forecastData.meta.avg_trust_score as number}/100
            </span>
          )}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {(['copilot', 'insights', 'quality'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{ flex: 1, padding: '6px 4px', borderRadius: '6px', border: 'none', background: activeTab === tab ? 'rgba(124,58,237,0.1)' : 'transparent', color: activeTab === tab ? '#7C3AED' : '#9CA3AF', cursor: 'pointer', fontSize: '11px', fontFamily: 'JetBrains Mono', fontWeight: activeTab === tab ? 600 : 400, transition: 'all 0.15s', textTransform: 'capitalize' }}>
              {tab}
            </button>
          ))}
        </div>

        {/* Active scenarios */}
        {activeScenarios.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
            {activeScenarios.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#D97706', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', padding: '3px 7px', borderRadius: '10px', fontFamily: 'JetBrains Mono' }}>
                {s.slice(0, 28)}{s.length > 28 ? '…' : ''}
                <button onClick={() => onScenarioRemove(s)} style={{ background: 'none', border: 'none', color: '#D97706', cursor: 'pointer', padding: 0, display: 'flex', lineHeight: 1 }}>
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tab content */}
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>

        {/* ── COPILOT TAB ── */}
        {activeTab === 'copilot' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ flex: 1, overflow: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {chatHistory.map(msg => {
                if (msg.type === 'user') return (
                  <div key={msg.id} style={{ alignSelf: 'flex-end', background: 'var(--text-main)', color: 'var(--bg-page)', padding: '9px 13px', borderRadius: '10px 10px 2px 10px', fontSize: '12px', maxWidth: '88%', fontFamily: 'JetBrains Mono', lineHeight: 1.5 }}>
                    &gt; {msg.text}
                  </div>
                );
                if (msg.type === 'error') return (
                  <div key={msg.id} style={{ alignSelf: 'flex-start', background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', padding: '10px 12px', maxWidth: '95%', fontSize: '12px', color: '#DC2626', fontFamily: 'JetBrains Mono' }}>
                    ⚠ {msg.text}
                  </div>
                );
                return (
                  <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    style={{ alignSelf: 'flex-start', background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '10px', padding: '13px', maxWidth: '97%', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '7px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Zap size={12} color="#7C3AED" /> {msg.headline}
                      </span>
                      {msg.trustScore != null && (
                        <span style={{ fontSize: '10px', fontWeight: 600, color: trustColor(msg.trustScore), background: `${trustColor(msg.trustScore)}15`, padding: '2px 6px', borderRadius: '4px', fontFamily: 'JetBrains Mono', flexShrink: 0 }}>
                          {msg.trustLabel} · {msg.trustScore}/100
                        </span>
                      )}
                    </div>
                    <p style={{ margin: '0 0 9px', fontSize: '12px', color: 'var(--text-sub)', lineHeight: '1.6' }}>
                      <strong style={{ color: '#374151' }}>Impact:</strong> {msg.impact}
                    </p>
                    <div style={{ background: 'var(--bg-page)', padding: '9px 11px', borderRadius: '6px', borderLeft: '2px solid #7C3AED' }}>
                      <p style={{ margin: 0, fontSize: '11px', color: '#374151', lineHeight: 1.5 }}>
                        <strong style={{ color: '#7C3AED' }}>Action:</strong> {msg.recommendation}
                      </p>
                    </div>
                    {msg.isFallback && (
                      <div style={{ marginTop: '6px', fontSize: '10px', color: '#9CA3AF', fontFamily: 'JetBrains Mono' }}>⚠ AI insights in fallback mode</div>
                    )}
                  </motion.div>
                );
              })}
              {isProcessing && (
                <div style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: '#7C3AED', padding: '8px', fontFamily: 'JetBrains Mono' }}>
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                    <Loader size={13} />
                  </motion.div>
                  Parsing variables & recalculating bounds…
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input zone */}
            <div style={{ padding: '12px', borderTop: '1px solid var(--border-light)', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: '6px', marginBottom: '10px', overflowX: 'auto', paddingBottom: '2px' }}>
                {QUICK_CHIPS.map(chip => (
                  <button key={chip.label} onClick={() => handleSend(chip.text)}
                    style={{ whiteSpace: 'nowrap', fontSize: '10px', background: 'var(--bg-page)', border: '1px solid var(--border-light)', color: 'var(--text-sub)', padding: '5px 10px', borderRadius: '14px', cursor: 'pointer', fontFamily: 'JetBrains Mono', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'; e.currentTarget.style.color = '#7C3AED'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.color = 'var(--text-sub)'; }}>
                    {chip.label}
                  </button>
                ))}
              </div>
              <div style={{ position: 'relative' }}>
                <textarea
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder="What if demand drops 20%? Or delay payments 15 days?"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 40px 10px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', fontSize: '12px', resize: 'none', height: '58px', fontFamily: 'Inter, sans-serif', outline: 'none', color: 'var(--text-main)', background: 'var(--bg-page)', transition: 'border-color 0.15s' }}
                  onFocus={e => e.target.style.borderColor = 'rgba(124,58,237,0.4)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border-light)'}
                />
                <button onClick={() => handleSend()} disabled={!inputText.trim() || isProcessing}
                  style={{ position: 'absolute', right: '8px', bottom: '10px', background: inputText.trim() && !isProcessing ? '#7C3AED' : 'var(--border-light)', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 8px', cursor: inputText.trim() && !isProcessing ? 'pointer' : 'not-allowed', display: 'flex', transition: 'background 0.15s' }}>
                  <Send size={13} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── INSIGHTS TAB ── */}
        {activeTab === 'insights' && (
          <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {!forecastData ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9CA3AF', fontSize: '13px', fontFamily: 'JetBrains Mono' }}>
                Run a forecast to see insights
              </div>
            ) : (
              <>
                {/* Impact summary */}
                {impact && (
                  <div style={{ background: impact.risk_level === 'Critical' ? 'rgba(239,68,68,0.06)' : impact.risk_level === 'High' ? 'rgba(245,158,11,0.06)' : 'rgba(16,185,129,0.06)', border: `1px solid ${impact.risk_level === 'Critical' ? 'rgba(239,68,68,0.2)' : impact.risk_level === 'High' ? 'rgba(245,158,11,0.2)' : 'rgba(16,185,129,0.2)'}`, borderRadius: '10px', padding: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                      {impact.risk_level === 'Critical' || impact.risk_level === 'High' ? <AlertTriangle size={14} color={impact.risk_level === 'Critical' ? '#ef4444' : '#f59e0b'} /> : <CheckCircle size={14} color="#10b981" />}
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>{impact.impact_type}</span>
                      <span style={{ marginLeft: 'auto', fontSize: '10px', fontFamily: 'JetBrains Mono', color: impact.pct_change_vs_avg >= 0 ? '#10b981' : '#ef4444' }}>
                        {impact.pct_change_vs_avg >= 0 ? '+' : ''}{impact.pct_change_vs_avg.toFixed(1)}% vs avg
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '12px', color: '#374151', lineHeight: 1.6 }}>{impact.impact_detail}</p>
                  </div>
                )}

                {/* Anomaly alerts */}
                {anomalyAlerts.length > 0 && (
                  <div>
                    <div style={{ fontSize: '10px', color: '#9CA3AF', fontFamily: 'JetBrains Mono', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                      Top Anomalies ({anomalyAlerts.length})
                    </div>
                    {anomalyAlerts.map((alert, i) => (
                      <div key={i} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '8px', padding: '11px', marginBottom: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>{alert.anomaly_headline}</span>
                          <span style={{ fontSize: '10px', color: alert.severity_label === 'Critical' ? '#ef4444' : alert.severity_label === 'High' ? '#f59e0b' : 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{alert.severity_label}</span>
                        </div>
                        <p style={{ margin: '0 0 6px', fontSize: '11px', color: 'var(--text-sub)', lineHeight: 1.5 }}>{alert.anomaly_explanation}</p>
                        <div style={{ fontSize: '11px', color: '#7C3AED', borderLeft: '2px solid #7C3AED', paddingLeft: '7px' }}>{alert.anomaly_action}</div>
                        <div style={{ fontSize: '10px', color: '#9CA3AF', marginTop: '5px', fontFamily: 'JetBrains Mono' }}>{alert.date}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pattern changes */}
                {forecastData.pattern_changes.length > 0 && (
                  <div style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '8px', padding: '11px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: '#D97706', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Activity size={12} /> {forecastData.pattern_changes.length} Regime Change{forecastData.pattern_changes.length > 1 ? 's' : ''} Detected
                    </div>
                    {forecastData.pattern_changes.slice(0, 3).map((cp, i) => (
                      <div key={i} style={{ fontSize: '11px', color: '#374151', marginBottom: '4px', fontFamily: 'JetBrains Mono' }}>
                        📍 {cp.date} — {cp.description}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── QUALITY TAB ── */}
        {activeTab === 'quality' && (
          <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {!dq ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9CA3AF', fontSize: '13px', fontFamily: 'JetBrains Mono' }}>
                Run a forecast to see data quality
              </div>
            ) : (
              <>
                {/* Overall score */}
                <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '10px', padding: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Database size={13} color="#7C3AED" /> Data Quality Score
                    </span>
                    <span style={{ fontSize: '20px', fontWeight: 700, color: dq.score >= 80 ? '#10b981' : dq.score >= 60 ? '#f59e0b' : '#ef4444', fontFamily: 'Space Grotesk, sans-serif' }}>
                      {dq.score.toFixed(0)}/100
                    </span>
                  </div>
                  {/* Score bar */}
                  <div style={{ height: '6px', background: '#F1F5F9', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${dq.score}%`, background: dq.score >= 80 ? '#10b981' : dq.score >= 60 ? '#f59e0b' : '#ef4444', borderRadius: '3px', transition: 'width 0.5s ease' }} />
                  </div>
                </div>

                {/* Metrics grid */}
                {[
                  { label: 'Completeness', value: `${dq.completeness.toFixed(1)}%`, good: dq.completeness >= 95 },
                  { label: 'Missing Rows', value: `${dq.missing_count} (${dq.missing_pct.toFixed(1)}%)`, good: dq.missing_count === 0 },
                  { label: 'Outliers', value: `${dq.outlier_count} (${dq.outlier_pct.toFixed(1)}%)`, good: dq.outlier_pct < 5 },
                  { label: 'Noise Level', value: dq.noise_level, good: dq.noise_level === 'Low' },
                  { label: 'Stability', value: `${dq.stability.toFixed(1)}/100`, good: dq.stability >= 60 },
                  { label: 'Total Rows', value: dq.total_rows.toLocaleString(), good: true },
                ].map(({ label, value, good }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', background: 'var(--bg-page)', borderRadius: '7px', border: '1px solid var(--border-light)' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{label}</span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: good ? '#059669' : '#D97706', fontFamily: 'JetBrains Mono' }}>{value}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SmeRiskCopilot;
