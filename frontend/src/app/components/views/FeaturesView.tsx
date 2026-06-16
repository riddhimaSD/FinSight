import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Brain, Shield, TrendingUp, Zap, BarChart2, Lock, Activity, ArrowRight,
  Upload, FileText, MessageSquare, Settings, Landmark, CheckCircle,
  Eye, GitBranch, LineChart, ChevronDown, ChevronRight, Database,
  ShieldCheck, FlaskConical, Layers, AreaChart, PieChart, Cpu, Terminal,
  AlertTriangle, Wheat, ShoppingCart,
} from 'lucide-react';

interface FeatureSection {
  id: string;
  icon: React.ReactNode;
  color: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  bullets: { icon: React.ReactNode; text: string }[];
  status: 'Live' | 'Beta' | 'Planned';
}

const featureSections: FeatureSection[] = [
  {
    id: 'data-ingestion',
    icon: <Upload size={22} />,
    color: '#7C3AED',
    badge: 'Core',
    title: 'Smart Data Ingestion',
    subtitle: 'CSV upload with automated schema validation and quality scoring',
    description: 'FinSight accepts CSV data across three financial domains — SME Cash Flow, Retail Balance, and Agricultural Prices. The ingestion pipeline runs automated quality checks, detects missing values, and assigns a data quality score before analysis begins.',
    bullets: [
      { icon: <CheckCircle size={14} />, text: 'Drag-and-drop CSV upload with live processing pipeline' },
      { icon: <CheckCircle size={14} />, text: 'Three domain modes: SME Cash Flow, Retail Balance, Agri-Prices' },
      { icon: <CheckCircle size={14} />, text: 'Automated schema validation — catches errors before processing' },
      { icon: <CheckCircle size={14} />, text: 'Demo data available for all three domains for instant exploration' },
      { icon: <CheckCircle size={14} />, text: 'Processing stages visualised in real-time with step-by-step feedback' },
    ],
    status: 'Live',
  },
  {
    id: 'conformal-prediction',
    icon: <AreaChart size={22} />,
    color: '#4F46E5',
    badge: 'AI Core',
    title: 'Advanced Prediction Engine',
    subtitle: 'Rigorous uncertainty bounds — not heuristic ranges',
    description: 'Unlike traditional forecasting tools that produce a single point estimate, FinSight\'s engine generates statistically valid upper and lower bounds. These bounds are guaranteed to contain the true value at your chosen confidence level.',
    bullets: [
      { icon: <FlaskConical size={14} />, text: 'Exponential smoothing as the base forecast model' },
      { icon: <FlaskConical size={14} />, text: 'Advanced wrappers generate coverage-guaranteed intervals' },
      { icon: <Eye size={14} />, text: 'Progressive visual bounds widen with forecast distance' },
      { icon: <TrendingUp size={14} />, text: 'Trust Score (0–100) computed from residual variance and model fit' },
      { icon: <BarChart2 size={14} />, text: 'Configurable volatility and forecast horizon (1–30 days)' },
      { icon: <CheckCircle size={14} />, text: 'Baseline comparison toggle to prove model value in real-time' },
    ],
    status: 'Live',
  },
  {
    id: 'sme-copilot',
    icon: <Brain size={22} />,
    color: '#059669',
    badge: 'AI Chat',
    title: 'SME Risk Copilot',
    subtitle: 'Natural language scenario chat that never hallucinates financial math',
    description: 'The SME Risk Copilot handles natural language understanding, while the core calculus engine does 100% of the actual financial calculations. This guarantees that no generated number is ever wrong — it\'s always computed, never guessed.',
    bullets: [
      { icon: <MessageSquare size={14} />, text: 'Natural language scenario input — type like you\'re texting your accountant' },
      { icon: <Brain size={14} />, text: 'Intelligent extraction of variables (amount, duration, percentage) from commands' },
      { icon: <Cpu size={14} />, text: 'Calculations apply extracted variables strictly to the core prediction model' },
      { icon: <Shield size={14} />, text: 'Zero-PII protocol: personal identifiers stripped before processing' },
      { icon: <Terminal size={14} />, text: 'Quick-chip scenarios for common stress tests (payment delays, revenue drops)' },
      { icon: <AlertTriangle size={14} />, text: 'Trust score updates with every scenario to reflect new uncertainty levels' },
    ],
    status: 'Beta',
  },
  {
    id: 'what-if-simulator',
    icon: <GitBranch size={22} />,
    color: '#D97706',
    badge: 'Simulation',
    title: 'Real-Time What-If Simulator',
    subtitle: 'Branch your forecast across multiple parallel scenarios simultaneously',
    description: 'The What-If Simulator lets you layer multiple scenarios on top of the baseline forecast in real time. Each scenario creates a new branch on the chart — you can see how a payment delay AND a revenue drop compound each other, or compare optimistic vs pessimistic scenarios side by side.',
    bullets: [
      { icon: <GitBranch size={14} />, text: 'Multi-scenario stacking: apply multiple variables simultaneously' },
      { icon: <LineChart size={14} />, text: 'Live chart updates — no page reload, no waiting' },
      { icon: <Eye size={14} />, text: 'Scenario branches rendered as distinct dashed overlays on the main forecast' },
      { icon: <AlertTriangle size={14} />, text: 'Week-3 cash valley detection with automatic alert generation' },
      { icon: <CheckCircle size={14} />, text: 'Scenario history tracked as structured audit trail cards' },
      { icon: <Settings size={14} />, text: 'Adjustable forecast horizon from 7 to 30 days with slider control' },
    ],
    status: 'Live',
  },
  {
    id: 'multi-domain',
    icon: <Layers size={22} />,
    color: '#2563EB',
    badge: 'Multi-Domain',
    title: 'Multi-Domain Intelligence',
    subtitle: 'Three financial contexts — one unified interface',
    description: 'FinSight supports three distinct financial domains, each with domain-specific data schemas, volatility profiles, and AI-generated insights. Switch between domains in the sidebar without losing your current analysis.',
    bullets: [
      { icon: <TrendingUp size={14} />, text: 'SME Cash Flow: daily revenue, expenses, liquidity runway forecasting' },
      { icon: <ShoppingCart size={14} />, text: 'Retail Balance: daily transaction volume, account balance, seasonal patterns' },
      { icon: <Wheat size={14} />, text: 'Agri-Prices: commodity price forecasting with harvest seasonality' },
      { icon: <Database size={14} />, text: 'Each domain has its own base parameters, volatility multipliers, and models' },
      { icon: <CheckCircle size={14} />, text: 'Domain switch persists across all four app views simultaneously' },
    ],
    status: 'Beta',
  },
  {
    id: 'enterprise-guardrails',
    icon: <ShieldCheck size={22} />,
    color: '#DC2626',
    badge: 'Security',
    title: 'Enterprise Guardrails',
    subtitle: 'Bank-grade architectural safety designed for regulated environments',
    description: 'FinSight was architected from the ground up for corporate compliance. Every component has a defined failure mode, a deterministic fallback, and a time-bounded response guarantee.',
    bullets: [
      { icon: <Shield size={14} />, text: 'Zero-PII Protocol: all personal identifiers stripped before processing' },
      { icon: <Zap size={14} />, text: 'Deterministic fallbacks: secure timeouts with graceful error UI' },
      { icon: <Brain size={14} />, text: 'Hallucination prevention: Strict separation of textual output vs calculation' },
      { icon: <Lock size={14} />, text: 'Prompt injection defense: Extraction isolates only numerical parameters' },
      { icon: <Landmark size={14} />, text: 'Data handling compliance: no data persisted without explicit consent' },
      { icon: <FileText size={14} />, text: 'Audit trail: every scenario change logged as a structured action card' },
    ],
    status: 'Live',
  },
  {
    id: 'executive-digest',
    icon: <PieChart size={22} />,
    color: '#7C3AED',
    badge: 'Reporting',
    title: 'Executive Digest',
    subtitle: '5-second business summary — no data science required',
    description: 'The Executive Digest translates complex statistical output into plain-English business intelligence. A board-ready summary is generated for every analysis: Trust Score, headline risk alert, recommended action, and a sparkline trend preview — all in under 5 seconds.',
    bullets: [
      { icon: <FileText size={14} />, text: 'Three KPI cards: Trust Score, Headline Alert, Data Quality rating' },
      { icon: <MessageSquare size={14} />, text: 'Impact narrative in plain English, not statistics jargon' },
      { icon: <CheckCircle size={14} />, text: 'Actionable recommendation with labelled scenario chips' },
      { icon: <LineChart size={14} />, text: 'Sparkline trend preview of the 14-day projection' },
      { icon: <ArrowRight size={14} />, text: 'One-click navigation to Deep Dive Dashboard for full analysis' },
    ],
    status: 'Live',
  },
  {
    id: 'export',
    icon: <FileText size={22} />,
    color: '#059669',
    badge: 'Export',
    title: 'Multi-Format Report Export',
    subtitle: 'Download board-ready reports in PDF, JSON, or CSV',
    description: 'Export your full analysis package in three formats: an executive PDF report for board presentations, machine-readable JSON for system integrations, and a tabular CSV for further analysis in Excel or Python.',
    bullets: [
      { icon: <FileText size={14} />, text: 'PDF: formatted executive report with KPIs, charts, and recommendations' },
      { icon: <Terminal size={14} />, text: 'JSON: full output package with upper/lower bounds and trust scores' },
      { icon: <Database size={14} />, text: 'CSV: tabular format with all historical and predicted data for external use' },
      { icon: <CheckCircle size={14} />, text: 'Report metadata includes domain, timestamp, and active model version' },
    ],
    status: 'Beta',
  },
];

const statusColors: Record<string, { bg: string; color: string; border: string }> = {
  Live: { bg: 'rgba(5,150,105,0.08)', color: '#059669', border: 'rgba(5,150,105,0.2)' },
  Beta: { bg: 'rgba(124,58,237,0.08)', color: '#7C3AED', border: 'rgba(124,58,237,0.2)' },
  Planned: { bg: 'rgba(107,114,128,0.08)', color: '#6B7280', border: 'rgba(107,114,128,0.2)' },
};

const FeaturesView: React.FC = () => {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<string | null>('conformal-prediction');

  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '100vh', color: 'var(--text-main)', fontFamily: 'Inter, sans-serif' }}>

      {/* Navbar */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 100, background: 'var(--bg-panel-trans)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border-light)', padding: '0 40px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 16px rgba(124,58,237,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '9px', padding: '4px 0' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={13} color="white" />
            </div>
            <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>FinSight</span>
          </button>
          <span style={{ color: '#D1D5DB' }}>/</span>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>features</span>
        </div>
        <button
          onClick={() => navigate('/app/drop')}
          style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', border: 'none', color: 'white', padding: '8px 18px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 500, boxShadow: '0 0 16px rgba(124,58,237,0.25)' }}
        >
          Try Dashboard <ArrowRight size={14} />
        </button>
      </nav>

      {/* Hero */}
      <section style={{ padding: '80px 40px 60px', maxWidth: '1200px', margin: '0 auto' }}>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: 'rgba(124,58,237,0.07)', border: '1px solid rgba(124,58,237,0.18)', borderRadius: '20px', padding: '5px 14px', marginBottom: '24px' }}>
            <Layers size={11} color="#7C3AED" />
            <span style={{ fontSize: '11px', color: '#7C3AED', fontFamily: 'JetBrains Mono' }}>PLATFORM FEATURES</span>
          </div>
          <h1 style={{ fontSize: '52px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.03em', margin: '0 0 20px', maxWidth: '700px', lineHeight: 1.1 }}>
            Everything inside<br />
            <span style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              FinSight's capabilities
            </span>
          </h1>
          <p style={{ fontSize: '17px', color: 'var(--text-sub)', maxWidth: '580px', lineHeight: '1.7', margin: '0 0 40px' }}>
            A full breakdown of each module — from data ingestion to generated board reports. Built for sophisticated enterprise environments.
          </p>
          {/* Stats strip */}
          <div style={{ display: 'flex', gap: '0', background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', maxWidth: '600px' }}>
            {[
              { val: '8', label: 'Feature Modules' },
              { val: '3', label: 'Financial Domains' },
              { val: 'Instantly', label: 'Actionable Insights' },
              { val: 'Secure', label: 'Data Processing' },
            ].map((s, i) => (
              <div key={i} style={{ flex: 1, padding: '18px 16px', textAlign: 'center', borderRight: i < 3 ? '1px solid var(--border-light)' : 'none' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', lineHeight: 1 }}>{s.val}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono', marginTop: '4px' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Feature accordion */}
      <section style={{ padding: '0 40px 80px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {featureSections.map((feat, idx) => {
            const isOpen = expanded === feat.id;
            const statusStyle = statusColors[feat.status];
            return (
              <motion.div
                key={feat.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.5 }}
                style={{ background: 'var(--bg-panel)', border: `1px solid ${isOpen ? `${feat.color}25` : 'var(--border-light)'}`, borderRadius: '16px', overflow: 'hidden', boxShadow: isOpen ? `0 8px 32px ${feat.color}12` : '0 2px 8px rgba(0,0,0,0.04)', transition: 'all 0.25s' }}
              >
                {/* Header row */}
                <button
                  onClick={() => setExpanded(isOpen ? null : feat.id)}
                  style={{ width: '100%', background: 'none', border: 'none', padding: '24px 28px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '16px', textAlign: 'left' }}
                >
                  <div style={{ width: '44px', height: '44px', borderRadius: '11px', background: `${feat.color}10`, border: `1px solid ${feat.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: feat.color, flexShrink: 0 }}>
                    {feat.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>{feat.title}</span>
                      <span style={{ fontSize: '10px', color: feat.color, background: `${feat.color}10`, border: `1px solid ${feat.color}22`, padding: '2px 8px', borderRadius: '10px', fontFamily: 'JetBrains Mono', fontWeight: 600 }}>{feat.badge}</span>
                      <span style={{ fontSize: '10px', color: statusStyle.color, background: statusStyle.bg, border: `1px solid ${statusStyle.border}`, padding: '2px 8px', borderRadius: '10px', fontFamily: 'JetBrains Mono' }}>{feat.status}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>{feat.subtitle}</p>
                  </div>
                  <div style={{ color: '#9CA3AF', flexShrink: 0, transition: 'transform 0.2s', transform: isOpen ? 'rotate(180deg)' : 'none' }}>
                    <ChevronDown size={18} />
                  </div>
                </button>

                {/* Expanded content */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: 'easeInOut' }}
                      style={{ overflow: 'hidden' }}
                    >
                      <div style={{ padding: '0 28px 28px', borderTop: `1px solid ${feat.color}12` }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px', paddingTop: '24px' }}>
                          {/* Left: description + bullets */}
                          <div>
                            <p style={{ margin: '0 0 20px', fontSize: '14px', color: 'var(--text-sub)', lineHeight: '1.75' }}>{feat.description}</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              {feat.bullets.map((b, bi) => (
                                <div key={bi} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                  <span style={{ color: feat.color, flexShrink: 0, marginTop: '1px' }}>{b.icon}</span>
                                  <span style={{ fontSize: '13px', color: 'var(--text-sub)', lineHeight: '1.5' }}>{b.text}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          {/* Right: CTA */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div style={{ padding: '20px', background: `${feat.color}06`, border: `1px solid ${feat.color}15`, borderRadius: '12px' }}>
                              <div style={{ fontSize: '12px', color: feat.color, fontFamily: 'JetBrains Mono', fontWeight: 600, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Zap size={12} /> Live in Dashboard
                              </div>
                              <p style={{ margin: '0 0 14px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                                This feature is available in the interactive dashboard. Upload any CSV and explore it yourself.
                              </p>
                              <button
                                onClick={() => navigate('/app/drop')}
                                style={{ display: 'flex', alignItems: 'center', gap: '6px', background: feat.color, border: 'none', color: 'white', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 500, fontFamily: 'Space Grotesk, sans-serif', transition: 'opacity 0.15s' }}
                                onMouseEnter={e => e.currentTarget.style.opacity = '0.88'}
                                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                              >
                                Try It Now <ChevronRight size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section style={{ padding: '60px 40px', background: 'var(--bg-panel)', borderTop: '1px solid var(--border-light)' }}>
        <div style={{ maxWidth: '700px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '36px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.02em', margin: '0 0 16px' }}>
            See it all in action
          </h2>
          <p style={{ fontSize: '15px', color: 'var(--text-sub)', margin: '0 0 32px', lineHeight: '1.7' }}>
            Every feature described above is live in the dashboard. Upload a CSV or use demo data to experience FinSight's full intelligence stack in under 60 seconds.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <motion.button
              onClick={() => navigate('/app/drop')}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', border: 'none', color: 'white', padding: '14px 30px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, boxShadow: '0 0 30px rgba(124,58,237,0.3)', fontSize: '15px' }}
            >
              Open Dashboard <ArrowRight size={16} />
            </motion.button>
            <motion.button
              onClick={() => navigate('/')}
              whileHover={{ scale: 1.02 }}
              style={{ background: 'var(--bg-page)', border: '1px solid var(--border-light)', color: '#2D3248', padding: '14px 24px', borderRadius: '10px', cursor: 'pointer', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 500, fontSize: '15px' }}
            >
              Back to Home
            </motion.button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FeaturesView;
