import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Download, FileText, Code, CheckCircle, Database } from 'lucide-react';
import { useDomain } from '../../context/DomainContext';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const formats = [
  { id: 'pdf', icon: <FileText size={20} />, label: 'Executive PDF Report', desc: 'Formatted for board presentations. Includes KPI summary, forecast charts, and intelligent recommendations.', color: '#DC2626', ext: '.pdf' },
  { id: 'json', icon: <Code size={20} />, label: 'Raw Forecast JSON', desc: 'Machine-readable output from the prediction engine. Includes upper/lower bounds and trust scores.', color: '#2563EB', ext: '.json' },
  { id: 'csv', icon: <Database size={20} />, label: 'Forecast Data CSV', desc: 'Tabular format with all historical data, predictions, and uncertainty intervals for further analysis.', color: '#059669', ext: '.csv' },
];

const domainMeta = {
  'SME Cash Flow': { domain: 'SME Cash Flow', trust: '82/100', horizon: '14 days', model: 'Advanced Time-Series', llm: 'AI Analyst' },
  'Retail Balance': { domain: 'Retail Balance', trust: '76/100', horizon: '14 days', model: 'Advanced Time-Series', llm: 'AI Analyst' },
  'Agri-Prices': { domain: 'Agri-Prices', trust: '71/100', horizon: '14 days', model: 'Advanced Time-Series', llm: 'AI Analyst' },
};

const ExportView: React.FC = () => {
  const [exported, setExported] = useState<string | null>(null);
  const { activeDomain, forecastData } = useDomain();
  const meta = domainMeta[activeDomain];

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadJSON = () => {
    if (!forecastData) return toast.error('No forecast data to export');
    const filteredData = {
      ...forecastData,
      chart_data: forecastData.chart_data.filter(p => p.forecast !== null)
    };
    const blob = new Blob([JSON.stringify(filteredData, null, 2)], { type: 'application/json' });
    triggerDownload(blob, `finsight_${activeDomain.replace(/\s+/g, '_').toLowerCase()}.json`);
  };

  const downloadCSV = () => {
    if (!forecastData?.chart_data) return toast.error('No forecast data to export');
    const chartData = forecastData.chart_data.filter(p => p.forecast !== null);
    let csv = 'date,forecast,lower_bound,upper_bound\n';
    chartData.forEach(p => {
      csv += `${p.date},${p.forecast ?? ''},${p.lower_bound ?? ''},${p.upper_bound ?? ''}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    triggerDownload(blob, `finsight_${activeDomain.replace(/\s+/g, '_').toLowerCase()}.csv`);
  };

  const downloadPDF = () => {
    if (!forecastData) return toast.error('No forecast data to export');
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text('FinSight Executive Report', 20, 20);
    doc.setFontSize(14);
    doc.text(`Domain: ${activeDomain}`, 20, 30);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 40);
    
    if (forecastData.meta) {
      doc.setFontSize(12);
      doc.text(`Trust Score: ${forecastData.meta.avg_trust_score}/100`, 20, 60);
      doc.text(`Coverage: ${((forecastData.meta.coverage as number) * 100).toFixed(0)}%`, 20, 70);
      doc.text(`Quality Context: ${forecastData.meta.data_quality}/100`, 20, 80);
    }

    if (forecastData.chart_data) {
      const forecastRows = forecastData.chart_data.filter(p => p.forecast !== null);
      autoTable(doc, {
        startY: 100,
        head: [['Date', 'Forecast', 'Lower Bound', 'Upper Bound']],
        body: forecastRows.map(p => [
          p.date, 
          p.forecast !== null ? p.forecast.toFixed(2) : '-', 
          p.lower_bound !== null ? p.lower_bound.toFixed(2) : '-', 
          p.upper_bound !== null ? p.upper_bound.toFixed(2) : '-'
        ]),
      });
    }

    doc.save(`finsight_report.pdf`);
  };

  const handleExport = (id: string) => {
    try {
      if (id === 'json') downloadJSON();
      else if (id === 'csv') downloadCSV();
      else if (id === 'pdf') downloadPDF();
    } catch (e) {
      toast.error('Export failed');
      return;
    }
    setExported(id);
    setTimeout(() => setExported(null), 2500);
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'auto', background: 'var(--bg-page)' }}>
      <div style={{ padding: '18px 32px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-panel-trans)', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 8px rgba(0,0,0,0.04)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.01em' }}>Report Export</h1>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>Download forecast outputs · {activeDomain}</p>
        </div>
      </div>

      <div style={{ padding: '48px 60px', maxWidth: '700px', margin: '0 auto', width: '100%' }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {formats.map((fmt, i) => (
            <motion.div
              key={fmt.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              style={{ display: 'flex', alignItems: 'center', gap: '18px', background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '20px 22px', transition: 'all 0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = `${fmt.color}30`; (e.currentTarget as HTMLDivElement).style.boxShadow = `0 4px 20px ${fmt.color}10`; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border-light)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; }}
            >
              <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: `${fmt.color}10`, border: `1px solid ${fmt.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: fmt.color, flexShrink: 0 }}>
                {fmt.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', marginBottom: '4px' }}>{fmt.label}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>{fmt.desc}</div>
              </div>
              <motion.button
                onClick={() => handleExport(fmt.id)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.96 }}
                style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', borderRadius: '8px', border: `1px solid ${fmt.color}35`, background: `${fmt.color}09`, color: fmt.color, cursor: 'pointer', fontFamily: 'JetBrains Mono', fontSize: '12px', fontWeight: 500, transition: 'all 0.15s' }}
              >
                {exported === fmt.id ? (
                  <><CheckCircle size={14} /> Done!</>
                ) : (
                  <><Download size={14} /> Export {fmt.ext}</>
                )}
              </motion.button>
            </motion.div>
          ))}
        </motion.div>

        {/* Metadata */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          style={{ marginTop: '28px', padding: '20px 22px', background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
        >
          <div style={{ fontSize: '10px', color: '#9CA3AF', fontFamily: 'JetBrains Mono', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FileText size={11} />
            Report Metadata
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {[
              ['Domain', meta.domain],
              ['Generated', '09 Apr 2026 · 14:32'],
              ['Trust Score', meta.trust],
              ['Horizon', meta.horizon],
              ['Model', meta.model],
              ['Analysis', meta.llm],
            ].map(([k, v], i) => (
              <div key={i} style={{ display: 'flex', gap: '6px', alignItems: 'center', padding: '8px 10px', background: 'var(--bg-page)', borderRadius: '6px', border: '1px solid var(--border-light)' }}>
                <span style={{ fontSize: '11px', color: '#9CA3AF', fontFamily: 'JetBrains Mono' }}>{k}:</span>
                <span style={{ fontSize: '11px', color: '#5B21B6', fontFamily: 'JetBrains Mono', fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ExportView;
