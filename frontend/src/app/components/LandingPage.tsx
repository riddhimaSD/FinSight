import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  ArrowRight, Brain, Shield, TrendingUp, Zap, BarChart2, Lock, Activity,
  ChevronRight, Sparkles, Layers, MessageSquare, Settings, Landmark,
  CheckCircle, AlertTriangle, Eye, GitBranch,
} from 'lucide-react';
import CardSwap, { Card } from './CardSwap';

// ─── Mini SVG Chart ───────────────────────────────────────────────
const MiniConformalChart = () => (
  <svg viewBox="0 0 380 110" style={{ width: '100%', height: '100px' }} preserveAspectRatio="none">
    <defs>
      <linearGradient id="areaGrad" x1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.04" />
      </linearGradient>
      <linearGradient id="forecastGrad" x1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#9B5CF6" stopOpacity="1" />
        <stop offset="100%" stopColor="#9B5CF6" stopOpacity="0.15" />
      </linearGradient>
    </defs>
    <path d="M160,30 C200,22 240,17 280,13 C320,10 350,9 380,8 L380,90 C350,93 320,98 280,103 C240,107 200,108 160,100 Z" fill="url(#areaGrad)" />
    <polyline points="0,72 30,68 60,62 90,65 120,58 160,55" stroke="rgba(255,255,255,0.8)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="160" y1="0" x2="160" y2="110" stroke="#EF4444" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.8" />
    <rect x="155" y="2" width="42" height="14" rx="3" fill="#EF4444" opacity="0.9" />
    <text x="176" y="13" fill="white" fontSize="8" fontFamily="JetBrains Mono" textAnchor="middle" fontWeight="600">TODAY</text>
    <polyline points="160,55 200,58 240,62 280,67 320,73 380,79" stroke="url(#forecastGrad)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <polyline points="160,30 200,22 240,17 280,13 320,10 380,8" stroke="rgba(124,58,237,0.5)" strokeWidth="1" fill="none" strokeDasharray="4,3" />
    <polyline points="160,100 200,108 240,107 280,103 320,98 380,90" stroke="rgba(124,58,237,0.5)" strokeWidth="1" fill="none" strokeDasharray="4,3" />
  </svg>
);

const MiniSparkline = () => (
  <svg viewBox="0 0 200 50" style={{ width: '100%', height: '45px' }} preserveAspectRatio="none">
    <defs>
      <linearGradient id="sparkGrad" x1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#10B981" stopOpacity="1" />
        <stop offset="80%" stopColor="#10B981" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.8" />
      </linearGradient>
    </defs>
    <polyline points="0,42 20,38 40,32 60,35 80,28 100,30 120,22 140,25 160,19 180,22 200,18" stroke="url(#sparkGrad)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ─── Card 1: Conformal Prediction ────────────────────────────────
const Card1 = () => (
  <div style={{ padding: '28px', height: '100%', display: 'flex', flexDirection: 'column', color: 'white', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#7C3AED', boxShadow: '0 0 8px rgba(124,58,237,0.8)' }} />
      <span style={{ fontSize: '10px', letterSpacing: '0.12em', color: '#9B5CF6', textTransform: 'uppercase', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>Conformal Prediction Engine</span>
    </div>
    <h3 style={{ margin: '0 0 16px 0', fontSize: '22px', fontWeight: 700, color: '#F0F0F8', fontFamily: 'Space Grotesk, sans-serif', lineHeight: '1.2' }}>
      Forecast Uncertainty<br />Bounds
    </h3>
    <div style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: '10px', padding: '12px 8px 4px', border: '1px solid rgba(255,255,255,0.07)' }}>
      <MiniConformalChart />
      <div style={{ display: 'flex', justifyContent: 'space-around', padding: '8px 4px 0', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '9px', color: 'rgba(124,58,237,0.8)', marginBottom: '2px', fontFamily: 'JetBrains Mono' }}>UPPER</div>
          <div style={{ fontSize: '13px', color: '#C4B5FD', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>₹18.4k</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '9px', color: '#9B5CF6', marginBottom: '2px', fontFamily: 'JetBrains Mono' }}>FORECAST</div>
          <div style={{ fontSize: '13px', color: '#A78BFA', fontWeight: 700, fontFamily: 'JetBrains Mono' }}>₹15.2k</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '9px', color: 'rgba(124,58,237,0.8)', marginBottom: '2px', fontFamily: 'JetBrains Mono' }}>LOWER</div>
          <div style={{ fontSize: '13px', color: '#C4B5FD', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>₹11.9k</div>
        </div>
      </div>
    </div>
    <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981', boxShadow: '0 0 6px rgba(16,185,129,0.6)' }} />
        <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>Trust Score: 88/100</span>
      </div>
      <span style={{ fontSize: '10px', color: '#6B7280', background: 'rgba(16,185,129,0.1)', padding: '2px 8px', borderRadius: '20px', border: '1px solid rgba(16,185,129,0.2)', fontFamily: 'JetBrains Mono' }}>HIGH CONFIDENCE</span>
    </div>
  </div>
);

// ─── Card 2: SME Risk Copilot ─────────────────────────────────────
const Card2 = () => (
  <div style={{ padding: '28px', height: '100%', display: 'flex', flexDirection: 'column', color: 'white', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981', boxShadow: '0 0 8px rgba(16,185,129,0.8)' }} />
      <span style={{ fontSize: '10px', letterSpacing: '0.12em', color: '#10B981', textTransform: 'uppercase', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>SME Risk Copilot · Active</span>
    </div>
    <h3 style={{ margin: '0 0 16px 0', fontSize: '22px', fontWeight: 700, color: '#F0F0F8', fontFamily: 'Space Grotesk, sans-serif', lineHeight: '1.2' }}>
      AI-Powered Risk<br />Intelligence
    </h3>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '10px', padding: '12px 14px', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '12px', color: '#E8E8F5', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Zap size={12} color="#F59E0B" style={{ flexShrink: 0 }} /> Baseline Cash Flow Stable
          </span>
          <span style={{ fontSize: '10px', color: '#10B981', background: 'rgba(16,185,129,0.12)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'JetBrains Mono' }}>88/100</span>
        </div>
        <p style={{ margin: '0 0 8px', fontSize: '12px', color: '#8B8BA8', lineHeight: '1.5' }}>
          <strong style={{ color: '#B0B0C8' }}>Impact:</strong> Liquidity sufficient to cover payroll & supplier obligations for 30 days.
        </p>
        <div style={{ borderLeft: '2px solid #7C3AED', paddingLeft: '8px' }}>
          <p style={{ margin: 0, fontSize: '11px', color: '#8B8BA8' }}>
            <strong style={{ color: '#9B5CF6' }}>Action:</strong> No immediate action required. Simulate stress tests below.
          </p>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '10px', color: '#7C3AED', background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)', padding: '4px 10px', borderRadius: '16px', fontFamily: 'JetBrains Mono', cursor: 'pointer' }}>Stress Test: 15-Day Delay</span>
        <span style={{ fontSize: '10px', color: '#7C3AED', background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)', padding: '4px 10px', borderRadius: '16px', fontFamily: 'JetBrains Mono', cursor: 'pointer' }}>Simulate: −20% Revenue</span>
      </div>
    </div>
    <MiniSparkline />
  </div>
);

// ─── Card 3: What-If Simulator ────────────────────────────────────
const Card3 = () => (
  <div style={{ padding: '28px', height: '100%', display: 'flex', flexDirection: 'column', color: 'white', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#F59E0B', boxShadow: '0 0 8px rgba(245,158,11,0.8)' }} />
      <span style={{ fontSize: '10px', letterSpacing: '0.12em', color: '#F59E0B', textTransform: 'uppercase', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>What-If Simulator</span>
    </div>
    <h3 style={{ margin: '0 0 16px 0', fontSize: '22px', fontWeight: 700, color: '#F0F0F8', fontFamily: 'Space Grotesk, sans-serif', lineHeight: '1.2' }}>
      Real-Time Scenario<br />Branching
    </h3>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ background: 'rgba(0,0,0,0.35)', borderRadius: '8px', padding: '10px 14px', border: '1px solid rgba(255,255,255,0.08)', fontFamily: 'JetBrains Mono', fontSize: '12px', color: '#A78BFA' }}>
        <span style={{ color: '#7C3AED', marginRight: '6px' }}>&gt;</span>
        What if payments are delayed 15 days?
      </div>
      <div style={{ background: 'rgba(245,158,11,0.05)', borderRadius: '10px', padding: '12px 14px', border: '1px solid rgba(245,158,11,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '12px', color: '#FCD34D', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
            <GitBranch size={12} color="#FCD34D" /> Scenario Applied
          </span>
          <span style={{ fontSize: '10px', color: '#F59E0B', background: 'rgba(245,158,11,0.15)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'JetBrains Mono' }}>65/100</span>
        </div>
        <p style={{ margin: '0 0 6px', fontSize: '12px', color: '#D0C0A0', lineHeight: '1.4' }}>Week 3 cash buffer drops to <strong style={{ color: '#EF4444' }}>-₹1,500</strong>. Incoming payment gap detected.</p>
        <p style={{ margin: 0, fontSize: '11px', color: '#9B7A50' }}>Action: Secure short-term revolving credit to bridge gap.</p>
      </div>
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <span style={{ fontSize: '10px', color: '#60A5FA', background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.25)', padding: '4px 10px', borderRadius: '6px', fontFamily: 'JetBrains Mono', display: 'flex', alignItems: 'center', gap: '6px' }}>
          Receivables: +15 Days <span style={{ color: '#6B7280', cursor: 'pointer' }}>×</span>
        </span>
      </div>
    </div>
  </div>
);

// ─── Card 4: Enterprise Guardrails ────────────────────────────────
const Card4 = () => (
  <div style={{ padding: '28px', height: '100%', display: 'flex', flexDirection: 'column', color: 'white', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#60A5FA', boxShadow: '0 0 8px rgba(96,165,250,0.8)' }} />
      <span style={{ fontSize: '10px', letterSpacing: '0.12em', color: '#60A5FA', textTransform: 'uppercase', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>Enterprise Guardrails</span>
    </div>
    <h3 style={{ margin: '0 0 18px 0', fontSize: '22px', fontWeight: 700, color: '#F0F0F8', fontFamily: 'Space Grotesk, sans-serif', lineHeight: '1.2' }}>
      Bank-Grade<br />Architecture
    </h3>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {[
        { icon: <Shield size={16} />, label: 'Zero-PII Protocol', desc: 'PII stripped before processing', color: '#10B981' },
        { icon: <Zap size={16} />, label: 'Deterministic Fallbacks', desc: 'Secure timeouts ensure stability', color: '#60A5FA' },
        { icon: <Brain size={16} />, label: 'Hallucination Prevention', desc: 'Strict separation of math and text', color: '#A78BFA' },
      ].map((g, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '10px 12px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <span style={{ color: g.color, flexShrink: 0, marginTop: '1px' }}>{g.icon}</span>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: g.color, marginBottom: '2px', fontFamily: 'JetBrains Mono' }}>{g.label}</div>
            <div style={{ fontSize: '11px', color: '#6B7280' }}>{g.desc}</div>
          </div>
          <div style={{ marginLeft: 'auto', width: '8px', height: '8px', borderRadius: '50%', background: g.color, boxShadow: `0 0 6px ${g.color}`, flexShrink: 0, marginTop: '4px' }} />
        </div>
      ))}
    </div>
    <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', background: 'rgba(96,165,250,0.07)', borderRadius: '8px', border: '1px solid rgba(96,165,250,0.15)' }}>
      <Landmark size={14} color="#93C5FD" />
      <span style={{ fontSize: '11px', color: '#93C5FD', fontFamily: 'JetBrains Mono', fontWeight: 500 }}>Bank-Grade Architecture</span>
    </div>
  </div>
);

// ─── Card 5: Progressive Opacity ─────────────────────────────────
const Card5 = () => (
  <div style={{ padding: '28px', height: '100%', display: 'flex', flexDirection: 'column', color: 'white', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#EC4899', boxShadow: '0 0 8px rgba(236,72,153,0.8)' }} />
      <span style={{ fontSize: '10px', letterSpacing: '0.12em', color: '#EC4899', textTransform: 'uppercase', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>Progressive Opacity Rendering</span>
    </div>
    <h3 style={{ margin: '0 0 14px 0', fontSize: '22px', fontWeight: 700, color: '#F0F0F8', fontFamily: 'Space Grotesk, sans-serif', lineHeight: '1.2' }}>
      Uncertainty as<br />Visual Language
    </h3>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '16px' }}>
      <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '10px', padding: '16px', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', gap: '4px' }}>
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} style={{ flex: 1, height: '3px', borderRadius: '2px', background: '#9B5CF6', opacity: 1 - (i / 22) }} />
          ))}
        </div>
        <div style={{ position: 'relative', height: '40px', background: 'rgba(124,58,237,0.06)', borderRadius: '6px', overflow: 'hidden' }}>
          {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: `${(i / 15) * 100}%`,
              top: `${20 - (i * 1.2)}%`,
              width: `${100 / 15 + 0.5}%`,
              height: `${8 + i * 2.5}%`,
              background: `rgba(124,58,237,${0.35 - i * 0.02})`,
            }} />
          ))}
          <div style={{ position: 'absolute', bottom: '25%', left: 0, right: 0, height: '2px', background: 'linear-gradient(to right, #9B5CF6 30%, rgba(124,58,237,0.1) 100%)' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px' }}>
          <span style={{ fontSize: '9px', color: '#6B7280', fontFamily: 'JetBrains Mono' }}>PRESENT</span>
          <span style={{ fontSize: '9px', color: '#6B7280', fontFamily: 'JetBrains Mono' }}>+30 DAYS →</span>
        </div>
      </div>
      <blockquote style={{ margin: 0, padding: '10px 14px', borderLeft: '2px solid #EC4899', background: 'rgba(236,72,153,0.05)', borderRadius: '0 8px 8px 0' }}>
        <p style={{ margin: 0, fontSize: '11px', color: '#9B8EA8', lineHeight: '1.6', fontStyle: 'italic' }}>
          "The forecast visually degrades in opacity as time goes on. The user instinctively understands that a fading line means lower certainty."
        </p>
      </blockquote>
    </div>
  </div>
);

// ─── Feature Cards data ───────────────────────────────────────────
const features = [
  { icon: <Brain size={20} />, title: 'Confidence Intervals', desc: 'Statistically rigorous uncertainty bounds that grow with forecast horizon — no black box guessing.', color: '#7C3AED' },
  { icon: <Zap size={20} />, title: 'Real-Time What-If Engine', desc: 'Natural language scenarios translated securely into instant calculations. Test the future effortlessly.', color: '#F59E0B' },
  { icon: <Eye size={20} />, title: 'Intuitive Visuals', desc: 'Visual indicators that clearly communicate statistical uncertainty — no math degree required.', color: '#60A5FA' },
  { icon: <Shield size={20} />, title: 'Enterprise Guardrails', desc: 'Zero-PII protocol, deterministic fallbacks, and prompt injection defense built for banking compliance.', color: '#10B981' },
  { icon: <TrendingUp size={20} />, title: 'Baseline Sanity Toggle', desc: "Compare the AI forecast against a Seasonal Naïve baseline to prove model alpha in real-time.", color: '#EC4899' },
  { icon: <Lock size={20} />, title: 'Audit Trail Dialogue', desc: 'Scenario history rendered as structured action cards — not chatbot bubbles. Every change is trackable.', color: '#A78BFA' },
];

// ─── Main Landing Page ────────────────────────────────────────────
const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouse = (e: MouseEvent) => {
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }
    };
    window.addEventListener('mousemove', handleMouse);
    return () => window.removeEventListener('mousemove', handleMouse);
  }, []);

  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '100vh', color: 'var(--text-main)', fontFamily: 'Inter, sans-serif', overflowX: 'hidden' }}>

      {/* ── Navbar ── */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, background: 'var(--bg-panel-trans)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border-light)', padding: '0 40px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 16px rgba(124,58,237,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(124,58,237,0.3)' }}>
            <Activity size={16} color="white" />
          </div>
          <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.02em' }}>FinSight</span>
          <span style={{ fontSize: '10px', color: '#7C3AED', background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.22)', padding: '2px 8px', borderRadius: '20px', fontFamily: 'JetBrains Mono', letterSpacing: '0.05em' }}>BETA</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
          {[
            { label: 'Architecture', path: '/architecture' },
            { label: 'Features', path: '/features' },
            { label: 'Dashboard', path: '/app/drop' },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => item.path && navigate(item.path)}
              style={{ background: 'none', border: 'none', color: 'var(--text-sub)', cursor: 'pointer', padding: '4px 0', transition: 'color 0.2s', fontSize: '14px', fontWeight: 500 }}
              onMouseEnter={e => (e.currentTarget.style.color = '#7C3AED')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-sub)')}
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={() => navigate('/app/drop')}
            style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', border: 'none', color: 'white', padding: '8px 20px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s', fontFamily: 'Inter, sans-serif', boxShadow: '0 0 20px rgba(124,58,237,0.25)', fontSize: '14px', fontWeight: 500 }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 24px rgba(124,58,237,0.45)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 0 20px rgba(124,58,237,0.25)'; }}
          >
            Enter Dashboard <ArrowRight size={14} />
          </button>
        </div>
      </nav>

      {/* ── Hero Section ── */}
      <section
        ref={heroRef}
        style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', paddingTop: '64px', position: 'relative', overflow: 'hidden' }}
      >
        {/* Background decorations */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(124,58,237,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.04) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
          <div style={{ position: 'absolute', top: '15%', left: '8%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.1) 0%, transparent 70%)', filter: 'blur(40px)' }} />
          <div style={{ position: 'absolute', bottom: '10%', right: '20%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(79,70,229,0.08) 0%, transparent 70%)', filter: 'blur(40px)' }} />
          <div style={{ position: 'absolute', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.05) 0%, transparent 70%)', transform: `translate(${mousePos.x - 150}px, ${mousePos.y - 150}px)`, transition: 'transform 0.3s ease', pointerEvents: 'none' }} />
        </div>

        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 40px', width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', alignItems: 'center', position: 'relative', zIndex: 1 }}>

          {/* LEFT: Hero Text */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: 'easeOut' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: '20px', padding: '6px 14px', marginBottom: '28px' }}>
              <Sparkles size={12} color="#7C3AED" />
              <span style={{ fontSize: '12px', color: '#7C3AED', fontFamily: 'JetBrains Mono', fontWeight: 500 }}>Enterprise-Grade Financial Intelligence</span>
            </div>

            <h1 style={{ fontSize: '58px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', lineHeight: '1.1', letterSpacing: '-0.03em', margin: '0 0 20px 0' }}>
              The AI Risk Advisor<br />
              <span style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #4F46E5 50%, #2563EB 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                Built for Banking
              </span>
            </h1>

            <p style={{ fontSize: '18px', color: 'var(--text-sub)', lineHeight: '1.7', margin: '0 0 36px', maxWidth: '520px' }}>
              FinSight transforms raw cash flow data into rigorous forecasts — then translates the numbers into plain-English business intelligence.
            </p>

            {/* Stats row */}
            <div style={{ display: 'flex', gap: '32px', marginBottom: '40px' }}>
              {[
                { val: '88/100', label: 'Avg Trust Score' },
                { val: '<2s', label: 'Analysis Time' },
                { val: '0%', label: 'Hallucination Rate' },
              ].map((stat, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}>
                  <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', lineHeight: 1 }}>{stat.val}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', fontFamily: 'JetBrains Mono' }}>{stat.label}</div>
                </motion.div>
              ))}
            </div>

            {/* CTAs */}
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
              <motion.button
                onClick={() => navigate('/app/drop')}
                whileHover={{ scale: 1.03, boxShadow: '0 8px 40px rgba(124,58,237,0.45)' }}
                whileTap={{ scale: 0.98 }}
                style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', border: 'none', color: 'white', padding: '14px 28px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, boxShadow: '0 0 30px rgba(124,58,237,0.3)', fontSize: '15px' }}
              >
                Open Dashboard <ArrowRight size={16} />
              </motion.button>
              <motion.button
                onClick={() => navigate('/features')}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', color: '#2D3248', padding: '14px 28px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 500, fontSize: '15px', transition: 'all 0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(124,58,237,0.4)'; (e.currentTarget as HTMLButtonElement).style.color = '#7C3AED'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-light)'; (e.currentTarget as HTMLButtonElement).style.color = '#2D3248'; }}
              >
                Explore Features <ChevronRight size={16} />
              </motion.button>
            </div>

            {/* Trust indicators */}
            <div style={{ display: 'flex', gap: '20px', marginTop: '36px', alignItems: 'center' }}>
              {['Bank-Grade Security', 'GDPR Compliant', 'Zero-PII'].map((badge, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <CheckCircle size={12} color="#059669" />
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{badge}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* RIGHT: CardSwap Animation */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
            style={{ position: 'relative', height: '560px', display: 'flex', justifyContent: 'center' }}
          >
            <div style={{ position: 'relative', height: '560px', width: '100%' }}>
              <CardSwap
                width={460}
                height={340}
                cardDistance={55}
                verticalDistance={65}
                delay={4500}
                pauseOnHover={true}
                skewAmount={5}
              >
                <Card><Card1 /></Card>
                <Card><Card2 /></Card>
                <Card><Card3 /></Card>
                <Card><Card4 /></Card>
                <Card><Card5 /></Card>
              </CardSwap>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <div style={{ position: 'absolute', bottom: '32px', left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', zIndex: 1 }}>
          <span style={{ fontSize: '10px', color: '#9CA3AF', letterSpacing: '0.12em', fontFamily: 'JetBrains Mono' }}>SCROLL TO EXPLORE</span>
          <motion.div animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} style={{ width: '1px', height: '30px', background: 'linear-gradient(to bottom, rgba(124,58,237,0.5), transparent)' }} />
        </div>
      </section>

      {/* ── Features Grid ── */}
      <section style={{ padding: '100px 40px', background: 'var(--bg-panel)', position: 'relative' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            style={{ textAlign: 'center', marginBottom: '60px' }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(124,58,237,0.07)', border: '1px solid rgba(124,58,237,0.18)', borderRadius: '20px', padding: '5px 14px', marginBottom: '20px' }}>
              <Layers size={11} color="#7C3AED" />
              <span style={{ fontSize: '11px', color: '#7C3AED', fontFamily: 'JetBrains Mono' }}>THE PLATFORM</span>
            </div>
            <h2 style={{ fontSize: '42px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.02em', margin: '0 0 16px' }}>
              Advanced Risk Architecture
            </h2>
            <p style={{ fontSize: '16px', color: 'var(--text-sub)', maxWidth: '560px', margin: '0 auto', lineHeight: '1.7' }}>
              Automated processing ensures zero hallucinations and strictly reliable outputs.
            </p>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            {features.map((feat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                whileHover={{ y: -4, boxShadow: `0 20px 60px rgba(0,0,0,0.08), 0 0 0 1px ${feat.color}25` }}
                style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '28px', cursor: 'default', transition: 'all 0.3s', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: `${feat.color}12`, border: `1px solid ${feat.color}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', color: feat.color }}>
                  {feat.icon}
                </div>
                <h4 style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>{feat.title}</h4>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-sub)', lineHeight: '1.65' }}>{feat.desc}</p>
              </motion.div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '48px' }}>
            <motion.button
              onClick={() => navigate('/features')}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              style={{ background: 'transparent', border: '1px solid rgba(124,58,237,0.3)', color: '#7C3AED', padding: '12px 28px', borderRadius: '10px', cursor: 'pointer', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 500, fontSize: '14px', display: 'inline-flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(124,58,237,0.06)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
            >
              View Full Feature Documentation <ArrowRight size={15} />
            </motion.button>
          </div>
        </div>
      </section>

      {/* ── Architecture Strip ── */}
      <section style={{ padding: '80px 40px', position: 'relative', background: 'var(--bg-page)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <h2 style={{ fontSize: '32px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.02em', margin: '0 0 12px' }}>How It Works</h2>
            <p style={{ fontSize: '15px', color: 'var(--text-sub)', margin: 0 }}>Three-layer architecture: Input → Intelligence → Insight</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr auto 1fr', gap: '0', alignItems: 'center' }}>
            {[
              { label: 'User Input', sub: 'Natural language scenario', color: '#2563EB', icon: <MessageSquare size={24} /> },
              null,
              { label: 'AI Analyst', sub: 'Language intelligence extraction', color: '#7C3AED', icon: <Brain size={24} /> },
              null,
              { label: 'Calculations Engine', sub: 'Rigorous mathematical bounds', color: '#059669', icon: <Settings size={24} /> },
            ].map((item, i) =>
              item === null ? (
                <div key={i} style={{ display: 'flex', justifyContent: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                    {[0, 1, 2, 3].map(d => (
                      <motion.div
                        key={d}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5, delay: d * 0.2 }}
                        style={{ width: '4px', height: '4px', borderRadius: '50%', background: '#7C3AED' }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.15 }}
                  style={{ background: 'var(--bg-panel)', border: `1px solid ${item.color}22`, borderRadius: '14px', padding: '28px', textAlign: 'center', boxShadow: '0 4px 16px rgba(0,0,0,0.05)' }}
                >
                  <div style={{ color: item.color, display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>{item.icon}</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px', fontFamily: 'Space Grotesk, sans-serif' }}>{item.label}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{item.sub}</div>
                </motion.div>
              )
            )}
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section style={{ padding: '100px 40px', position: 'relative', overflow: 'hidden', background: 'var(--bg-panel)' }}>
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '600px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.08) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: '700px', margin: '0 auto', textAlign: 'center', position: 'relative' }}>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 style={{ fontSize: '48px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.02em', margin: '0 0 20px' }}>
              Ready to see the<br />
              <span style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                math in action?
              </span>
            </h2>
            <p style={{ fontSize: '16px', color: 'var(--text-sub)', margin: '0 0 40px', lineHeight: '1.7' }}>
              Upload your SME cash flow data and watch FinSight generate conformal prediction bounds, AI-translated risk alerts, and interactive scenario simulations in seconds.
            </p>
            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center' }}>
              <motion.button
                onClick={() => navigate('/app/drop')}
                whileHover={{ scale: 1.04, boxShadow: '0 12px 50px rgba(124,58,237,0.45)' }}
                whileTap={{ scale: 0.97 }}
                style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', border: 'none', color: 'white', padding: '16px 36px', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, boxShadow: '0 0 40px rgba(124,58,237,0.3)', fontSize: '16px' }}
              >
                Upload Data & Get Insights <ArrowRight size={18} />
              </motion.button>
              <motion.button
                onClick={() => navigate('/app/dashboard')}
                whileHover={{ scale: 1.02 }}
                style={{ background: 'var(--bg-page)', border: '1px solid var(--border-light)', color: '#2D3248', padding: '16px 28px', borderRadius: '12px', cursor: 'pointer', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 500, fontSize: '16px', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'; e.currentTarget.style.color = '#7C3AED'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.color = '#2D3248'; }}
              >
                View Live Demo
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ borderTop: '1px solid var(--border-light)', padding: '30px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-page)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={16} color="#7C3AED" />
          <span style={{ fontSize: '14px', fontWeight: 600, color: '#2D3248', fontFamily: 'Space Grotesk, sans-serif' }}>FinSight</span>
          <span style={{ fontSize: '12px', color: '#9CA3AF' }}>· Financial Intelligence</span>
        </div>
        <div style={{ display: 'flex', gap: '24px' }}>
          {['Security Audit', 'Privacy Policy', 'Terms of Service'].map((item, i) => (
            <span key={i} style={{ fontSize: '12px', color: '#9CA3AF', cursor: 'pointer', transition: 'color 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-sub)')}
              onMouseLeave={e => (e.currentTarget.style.color = '#9CA3AF')}>
              {item}
            </span>
          ))}
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
