import React, { useState } from 'react';
import { motion } from 'motion/react';
import UncertaintySimulator from '../dashboard/UncertaintySimulator';
import SmeRiskCopilot from '../dashboard/SmeRiskCopilot';
import { useDomain } from '../../context/DomainContext';
import { ScenarioParams } from '../../../services/api';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';

const DashboardView: React.FC = () => {
  const [activeScenarios, setActiveScenarios] = useState<string[]>([]);
  const [scenarioParams, setScenarioParams] = useState<ScenarioParams | null>(null);
  const { activeDomain, forecastData } = useDomain();

  const handleScenarioApply = (tag: string, params: ScenarioParams) => {
    setActiveScenarios(prev => prev.includes(tag) ? prev : [...prev, tag]);
    setScenarioParams(params);
  };

  const handleScenarioRemove = (tag: string) => {
    setActiveScenarios(prev => prev.filter(s => s !== tag));
    if (activeScenarios.length <= 1) setScenarioParams(null);
  };

  const meta = forecastData?.meta;

  return (
    <PanelGroup direction="horizontal" style={{ height: '100vh', overflow: 'hidden', background: 'var(--bg-page)' }}>

      {/* Center Canvas */}
      <Panel defaultSize={70} minSize={40} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>

        {/* Top bar */}
        <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-panel-trans)', backdropFilter: 'blur(10px)', flexShrink: 0, boxShadow: '0 1px 8px rgba(0,0,0,0.04)' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '17px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>Deep Dive Dashboard</h1>
            <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>
              Conformal Prediction · {activeDomain}
              {meta && ` · ${meta.series_length as number} rows · ${meta.elapsed_ms as number}ms`}
            </p>
          </div>
          {meta && (
            <div style={{ display: 'flex', gap: '8px' }}>
              {[
                { val: `${meta.avg_trust_score as number}/100`, label: 'Trust' },
                { val: `${((meta.coverage as number) * 100).toFixed(0)}%`, label: 'Coverage' },
                { val: `${meta.data_quality as number}/100`, label: 'Quality' },
              ].map((kpi, i) => (
                <div key={i} style={{ textAlign: 'center', padding: '5px 10px', background: 'var(--bg-panel)', borderRadius: '7px', border: '1px solid var(--border-light)', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', lineHeight: 1 }}>{kpi.val}</div>
                  <div style={{ fontSize: '9px', color: '#9CA3AF', fontFamily: 'JetBrains Mono', marginTop: '2px', textTransform: 'uppercase' }}>{kpi.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chart */}
        <div style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
          <UncertaintySimulator activeScenarios={activeScenarios} scenarioParams={scenarioParams} />
        </div>
        </motion.div>
      </Panel>

      <PanelResizeHandle style={{ width: '4px', background: 'var(--border-light)', cursor: 'col-resize', zIndex: 50, transition: 'background-color 0.2s ease' }} />

      {/* Right Copilot Panel */}
      <Panel defaultSize={30} minSize={20} collapsible={true} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.1 }}
          style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <SmeRiskCopilot
            onScenarioApply={handleScenarioApply}
            onScenarioRemove={handleScenarioRemove}
            activeScenarios={activeScenarios}
          />
        </motion.div>
      </Panel>
    </PanelGroup>
  );
};

export default DashboardView;
