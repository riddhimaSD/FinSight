import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, CheckCircle, Circle, Loader, FileText, ArrowRight, X, Search, BarChart2, Brain, TrendingUp, ShoppingCart, Wheat } from 'lucide-react';
import { useDomain, Domain } from '../../context/DomainContext';
import { api, DOMAIN_MAP, UploadFeedback } from '../../../services/api';
import { toast } from 'sonner';

type Stage = 'idle' | 'processing' | 'done';

const steps = [
  { label: 'Checking data format and consistency...', sublabel: 'Validating against domain schema', icon: <Search size={18} /> },
  { label: 'Generating baseline forecasts...', sublabel: 'Calculating strict bounds', icon: <BarChart2 size={18} /> },
  { label: 'Extracting key insights and risks...', sublabel: 'Language intelligence analysis', icon: <Brain size={18} /> },
];

const domainConfig: Record<Domain, { icon: React.ReactNode; color: string; demoFile: string; desc: string; columns: string[] }> = {
  'SME Cash Flow': {
    icon: <TrendingUp size={14} />,
    color: '#7C3AED',
    demoFile: 'sme_cashflow_demo_data.csv',
    desc: 'Cash flow, liquidity, and runway analysis',
    columns: ['date', 'revenue', 'expenses', 'cash_balance'],
  },
  'Retail Balance': {
    icon: <ShoppingCart size={14} />,
    color: '#2563EB',
    demoFile: 'retail_balance_demo_data.csv',
    desc: 'Daily transactions and account balance',
    columns: ['date', 'transactions', 'sales', 'account_balance'],
  },
  'Agri-Prices': {
    icon: <Wheat size={14} />,
    color: '#D97706',
    demoFile: 'agri_prices_demo_data.csv',
    desc: 'Commodity price forecasting with seasonality',
    columns: ['date', 'commodity', 'price_per_quintal', 'volume'],
  },
};

const DropView: React.FC = () => {
  const navigate = useNavigate();
  const { activeDomain, setActiveDomain, incrementUploadVersion } = useDomain();
  const [stage, setStage] = useState<Stage>('idle');
  const [currentStep, setCurrentStep] = useState(-1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<UploadFeedback | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cfg = domainConfig[activeDomain];

  const startProcessing = async (file: File | null, name: string, useDemoData = false) => {
    setFileName(name);
    setStage('processing');
    setCompletedSteps([]);

    // Actual API Upload Call
    try {
      if (!useDemoData && file) {
        const domainId = DOMAIN_MAP[activeDomain];
        const result = await api.uploadData(file, domainId);
        incrementUploadVersion(); // Clear stale data, force re-fetch
        toast.success(`Uploaded ${result.rows} rows`, { description: `Data loaded for ${activeDomain}` });
      }
    } catch (err: any) {
      if (err?.is_llm_guided) {
        setUploadError(err as UploadFeedback);
        setStage('idle');
        return;
      }
      toast.error('Upload Failed', { description: err.message });
      reset();
      return;
    }

    const runStep = (s: number) => {
      setCurrentStep(s);
      setTimeout(() => {
        setCompletedSteps(prev => [...prev, s]);
        if (s < 2) {
          setTimeout(() => runStep(s + 1), 300);
        } else {
          setTimeout(() => {
            setStage('done');
            setTimeout(() => navigate('/app/digest'), 1200);
          }, 600);
        }
      }, 800 + s * 200); // slightly faster UI animation since we already waited for upload
    };

    setTimeout(() => runStep(0), 400);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) startProcessing(file, file.name);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) startProcessing(file, file.name);
  };

  const handleDemoUpload = () => startProcessing(null, cfg.demoFile, true);

  const reset = () => {
    setStage('idle');
    setCurrentStep(-1);
    setCompletedSteps([]);
    setFileName(null);
    setUploadError(null);
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'auto', background: 'var(--bg-page)' }}>
      {/* Header bar */}
      <div style={{ padding: '18px 32px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-panel-trans)', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 8px rgba(0,0,0,0.04)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.01em' }}>Data Ingestion</h1>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>Drop · Upload · Analyse</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(5,150,105,0.07)', border: '1px solid rgba(5,150,105,0.2)', borderRadius: '8px', padding: '6px 12px' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#059669', boxShadow: '0 0 6px rgba(5,150,105,0.5)' }} />
          <span style={{ fontSize: '11px', color: '#059669', fontFamily: 'JetBrains Mono', fontWeight: 500 }}>Pipeline Ready</span>
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, padding: '48px 60px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ maxWidth: '620px', width: '100%' }}>

          <AnimatePresence mode="wait">
            {stage === 'idle' && uploadError && (
              <motion.div key="error" initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
                <div style={{ background: '#FFF1F2', border: '1px solid #FECDD3', borderRadius: '16px', padding: '32px', marginBottom: '24px', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#EF4444' }} />
                  
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px' }}>
                    <div style={{ background: '#FFE4E6', padding: '12px', borderRadius: '12px', color: '#E11D48', flexShrink: 0 }}>
                      <Brain size={24} />
                    </div>
                    
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 600, color: '#881337', fontFamily: 'Space Grotesk, sans-serif' }}>
                        {uploadError.error_title}
                      </h3>
                      <p style={{ margin: '0 0 20px', color: '#BE123C', fontSize: '14px', lineHeight: '1.6' }}>
                        {uploadError.error_message}
                      </p>
                      
                      <div style={{ background: 'var(--bg-panel-trans)', borderRadius: '8px', padding: '16px', border: '1px dashed #FDA4AF' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <CheckCircle size={14} color="#059669" />
                          <span style={{ fontSize: '12px', fontWeight: 600, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Required Action</span>
                        </div>
                        <p style={{ margin: 0, color: '#064E3B', fontSize: '14px', fontWeight: 500 }}>
                          {uploadError.expected_action}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      onClick={reset}
                      style={{ background: '#E11D48', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontSize: '14px', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'background 0.2s' }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#BE123C'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#E11D48'}
                    >
                      <Upload size={16} />
                      Try Another File
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {stage === 'idle' && !uploadError && (
              <motion.div key="idle" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div style={{ marginBottom: '28px' }}>
                  <h2 style={{ margin: '0 0 8px', fontSize: '30px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.02em' }}>
                    Upload Your Data
                  </h2>
                  <p style={{ margin: 0, color: 'var(--text-sub)', fontSize: '14px', lineHeight: '1.6' }}>
                    Select a domain and upload your CSV to start generating predictive forecasts and intelligent risk insights.
                  </p>
                </div>

                {/* Domain selector */}
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', fontSize: '11px', color: '#9CA3AF', marginBottom: '10px', fontFamily: 'JetBrains Mono', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Select Domain</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {(Object.keys(domainConfig) as Domain[]).map((d) => {
                      const dcfg = domainConfig[d];
                      const isSelected = activeDomain === d;
                      return (
                        <motion.button
                          key={d}
                          onClick={() => setActiveDomain(d)}
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.98 }}
                          style={{
                            flex: 1,
                            padding: '12px 10px',
                            borderRadius: '10px',
                            border: isSelected ? `1px solid ${dcfg.color}40` : '1px solid var(--border-light)',
                            background: isSelected ? `${dcfg.color}08` : 'var(--bg-panel)',
                            color: isSelected ? dcfg.color : 'var(--text-muted)',
                            cursor: 'pointer',
                            transition: 'all 0.15s',
                            fontFamily: 'JetBrains Mono',
                            fontSize: '11px',
                            fontWeight: isSelected ? 600 : 400,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '6px',
                            boxShadow: isSelected ? `0 0 0 1px ${dcfg.color}20, 0 4px 12px ${dcfg.color}10` : '0 1px 3px rgba(0,0,0,0.04)',
                          }}
                        >
                          <span style={{ color: isSelected ? dcfg.color : '#9CA3AF' }}>{dcfg.icon}</span>
                          {d}
                        </motion.button>
                      );
                    })}
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: '11px', color: '#9CA3AF', fontFamily: 'JetBrains Mono' }}>{cfg.desc}</p>
                </div>

                {/* Drop zone */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: `2px dashed ${isDragOver ? cfg.color : '#D1D5DB'}`,
                    borderRadius: '16px',
                    padding: '60px 40px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: isDragOver ? `${cfg.color}06` : 'var(--bg-panel)',
                    transition: 'all 0.2s',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: isDragOver ? `0 0 30px ${cfg.color}15` : '0 2px 12px rgba(0,0,0,0.04)',
                  }}
                >
                  <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileInput} style={{ display: 'none' }} />
                  {isDragOver && <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at center, ${cfg.color}08 0%, transparent 70%)`, pointerEvents: 'none' }} />}

                  <motion.div animate={{ y: isDragOver ? -8 : 0 }} transition={{ duration: 0.3 }}>
                    <div style={{ width: '60px', height: '60px', borderRadius: '14px', background: `${cfg.color}10`, border: `1px solid ${cfg.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: `0 0 20px ${cfg.color}15`, color: cfg.color }}>
                      <Upload size={24} />
                    </div>
                    <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>
                      {isDragOver ? 'Drop it here' : 'Drop your CSV here'}
                    </h3>
                    <p style={{ margin: '0 0 20px', fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                      Drag & drop your <code style={{ color: cfg.color, background: `${cfg.color}10`, padding: '1px 5px', borderRadius: '3px', fontFamily: 'JetBrains Mono' }}>.csv</code> file or click to browse
                    </p>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                      {cfg.columns.map((col) => (
                        <span key={col} style={{ fontSize: '10px', color: 'var(--text-muted)', background: 'var(--bg-page)', border: '1px solid var(--border-light)', padding: '3px 8px', borderRadius: '4px', fontFamily: 'JetBrains Mono' }}>{col}</span>
                      ))}
                    </div>
                  </motion.div>
                </div>

                {/* Divider */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '24px 0' }}>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border-light)' }} />
                  <span style={{ fontSize: '11px', color: '#9CA3AF', fontFamily: 'JetBrains Mono' }}>OR</span>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border-light)' }} />
                </div>

                {/* Demo upload */}
                <motion.button
                  onClick={handleDemoUpload}
                  whileHover={{ scale: 1.02, boxShadow: `0 4px 24px ${cfg.color}25` }}
                  whileTap={{ scale: 0.98 }}
                  style={{ width: '100%', padding: '14px', borderRadius: '10px', border: `1px solid ${cfg.color}30`, background: `${cfg.color}07`, color: cfg.color, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 500, transition: 'all 0.2s', fontSize: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                >
                  <FileText size={16} />
                  Use Demo Data: {cfg.demoFile}
                  <ArrowRight size={14} />
                </motion.button>
              </motion.div>
            )}

            {(stage === 'processing' || stage === 'done') && (
              <motion.div key="processing" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '16px', padding: '40px', position: 'relative', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
                  <button onClick={reset} style={{ position: 'absolute', top: '16px', right: '16px', background: 'var(--bg-page)', border: '1px solid var(--border-light)', borderRadius: '6px', color: '#9CA3AF', cursor: 'pointer', display: 'flex', padding: '5px' }}>
                    <X size={14} />
                  </button>

                  {/* File name */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '32px', padding: '12px 14px', background: `${cfg.color}07`, borderRadius: '8px', border: `1px solid ${cfg.color}20` }}>
                    <FileText size={16} color={cfg.color} />
                    <span style={{ fontSize: '13px', color: '#2D3248', fontFamily: 'JetBrains Mono' }}>{fileName}</span>
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', color: cfg.color, background: `${cfg.color}10`, padding: '2px 8px', borderRadius: '4px', fontFamily: 'JetBrains Mono', border: `1px solid ${cfg.color}20` }}>
                      <span style={{ color: cfg.color }}>{domainConfig[activeDomain].icon}</span>
                      {activeDomain}
                    </div>
                  </div>

                  {/* Steps */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {steps.map((step, i) => {
                      const isDone = completedSteps.includes(i);
                      const isActive = currentStep === i && !isDone;
                      return (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: currentStep >= i ? 1 : 0.35, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px',
                            background: isDone ? 'rgba(5,150,105,0.06)' : isActive ? `${cfg.color}07` : 'var(--bg-page)',
                            border: `1px solid ${isDone ? 'rgba(5,150,105,0.2)' : isActive ? `${cfg.color}25` : 'var(--border-light)'}`,
                            transition: 'all 0.3s',
                          }}
                        >
                          <div style={{ flexShrink: 0 }}>
                            {isDone ? (
                              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.4 }}>
                                <CheckCircle size={20} color="#059669" />
                              </motion.div>
                            ) : isActive ? (
                              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                                <Loader size={20} color={cfg.color} />
                              </motion.div>
                            ) : (
                              <Circle size={20} color="#D1D5DB" />
                            )}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '14px', fontWeight: 500, color: isDone ? '#059669' : isActive ? 'var(--text-main)' : '#9CA3AF', fontFamily: 'Space Grotesk, sans-serif', transition: 'color 0.3s' }}>
                              {step.label}
                            </div>
                            <div style={{ fontSize: '11px', color: isDone ? '#059669' : '#9CA3AF', marginTop: '2px', fontFamily: 'JetBrains Mono', opacity: 0.8 }}>{step.sublabel}</div>
                          </div>
                          <span style={{ color: isDone ? '#059669' : isActive ? cfg.color : '#D1D5DB' }}>{step.icon}</span>
                        </motion.div>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {stage === 'done' && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{ marginTop: '24px', padding: '16px', background: 'rgba(5,150,105,0.07)', borderRadius: '10px', border: '1px solid rgba(5,150,105,0.2)', textAlign: 'center' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '14px', fontWeight: 600, color: '#059669', marginBottom: '4px', fontFamily: 'Space Grotesk, sans-serif' }}>
                          <CheckCircle size={16} /> Analysis Complete
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>Routing to Executive Digest...</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default DropView;
