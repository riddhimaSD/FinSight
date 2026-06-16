import React from 'react';
import { NavLink, useLocation } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Upload, FileText, LayoutDashboard, Download, Activity,
  ChevronLeft, TrendingUp, PanelLeftClose, PanelLeftOpen,
  ShoppingCart, Wheat, Moon, Sun,
} from 'lucide-react';
import { useDomain, Domain } from '../../context/DomainContext';
import { useTheme } from 'next-themes';

const navItems = [
  { icon: <Upload size={18} />, label: 'Data Drop', path: '/app/drop', desc: 'Ingest CSV' },
  { icon: <FileText size={18} />, label: 'Executive Digest', path: '/app/digest', desc: '5-second summary' },
  { icon: <LayoutDashboard size={18} />, label: 'Deep Dive', path: '/app/dashboard', desc: 'Interactive forecast' },
  { icon: <Download size={18} />, label: 'Export Report', path: '/app/export', desc: 'PDF / JSON' },
];

const domainItems: { label: Domain; icon: React.ReactNode }[] = [
  { label: 'SME Cash Flow', icon: <TrendingUp size={11} /> },
  { label: 'Retail Balance', icon: <ShoppingCart size={11} /> },
  { label: 'Agri-Prices', icon: <Wheat size={11} /> },
];

interface SidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed = false, onToggle, onNavigate }) => {
  const location = useLocation();
  const { activeDomain, setActiveDomain } = useDomain();
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 224 }}
      transition={{ type: 'spring', stiffness: 380, damping: 38 }}
      style={{
        flexShrink: 0,
        background: 'var(--bg-panel)',
        borderRight: '1px solid var(--border-light)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        overflow: 'hidden',
        boxShadow: '2px 0 12px rgba(124,58,237,0.05)',
      }}
    >
      {/* Logo + Collapse Toggle */}
      <div style={{
        padding: collapsed ? '12px 0' : '18px 16px',
        borderBottom: '1px solid var(--border-light)',
        display: 'flex',
        flexDirection: collapsed ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        gap: '8px',
        minHeight: '72px',
      }}>
        {!collapsed && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 14px rgba(124,58,237,0.3)', flexShrink: 0 }}>
                <Activity size={14} color="white" />
              </div>
              <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.02em' }}>FinSight</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '5px', paddingLeft: '2px' }}>
              <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#059669', boxShadow: '0 0 5px rgba(5,150,105,0.5)' }} />
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>System · Operational</span>
            </div>
          </div>
        )}

        {collapsed && (
          <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 14px rgba(124,58,237,0.3)' }}>
            <Activity size={14} color="white" />
          </div>
        )}

        {/* Toggle button — always visible */}
        <button
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            background: 'rgba(124,58,237,0.07)',
            border: '1px solid rgba(124,58,237,0.15)',
            borderRadius: '7px',
            padding: '5px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#7C3AED',
            transition: 'all 0.15s',
            flexShrink: 0,
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(124,58,237,0.14)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(124,58,237,0.07)'; }}
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
        </button>
      </div>

      {/* Nav items */}
      <nav style={{ flex: 1, padding: collapsed ? '12px 8px' : '14px 10px', display: 'flex', flexDirection: 'column', gap: '3px', overflowY: 'auto' }}>
        {!collapsed && (
          <div style={{ fontSize: '9px', color: '#9CA3AF', letterSpacing: '0.1em', padding: '4px 8px 8px', fontFamily: 'JetBrains Mono', textTransform: 'uppercase' }}>Navigation</div>
        )}
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              style={{ textDecoration: 'none' }}
            >
              <motion.div
                whileHover={{ x: collapsed ? 0 : 2 }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: collapsed ? 0 : '10px',
                  padding: collapsed ? '10px 0' : '9px 10px',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  borderRadius: '8px',
                  background: isActive ? 'rgba(124,58,237,0.09)' : 'transparent',
                  border: isActive ? '1px solid rgba(124,58,237,0.2)' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {isActive && !collapsed && (
                  <div style={{ position: 'absolute', left: 0, top: '20%', bottom: '20%', width: '2px', borderRadius: '1px', background: '#7C3AED', boxShadow: '0 0 8px rgba(124,58,237,0.6)' }} />
                )}
                <div style={{ color: isActive ? '#7C3AED' : '#9CA3AF', display: 'flex', flexShrink: 0 }}>
                  {item.icon}
                </div>
                <AnimatePresence>
                  {!collapsed && (
                    <motion.div
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.18 }}
                      style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}
                    >
                      <div style={{ fontSize: '13px', fontWeight: 500, color: isActive ? 'var(--text-main)' : 'var(--text-sub)', fontFamily: 'Space Grotesk, sans-serif', lineHeight: 1.2 }}>{item.label}</div>
                      <div style={{ fontSize: '10px', color: '#9CA3AF', fontFamily: 'JetBrains Mono', marginTop: '1px' }}>{item.desc}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </NavLink>
          );
        })}
      </nav>

      {/* Domain selector */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{ padding: '14px 12px', borderTop: '1px solid var(--border-light)' }}
          >
            <div style={{ fontSize: '9px', color: '#9CA3AF', letterSpacing: '0.1em', marginBottom: '8px', fontFamily: 'JetBrains Mono', textTransform: 'uppercase' }}>Active Domain</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {domainItems.map((domain) => {
                const isActive = activeDomain === domain.label;
                return (
                  <motion.div
                    key={domain.label}
                    whileHover={{ x: 2 }}
                    onClick={() => setActiveDomain(domain.label)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 8px',
                      borderRadius: '7px',
                      background: isActive ? 'rgba(124,58,237,0.08)' : 'transparent',
                      border: isActive ? '1px solid rgba(124,58,237,0.18)' : '1px solid transparent',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = 'rgba(124,58,237,0.04)'; }}
                    onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
                  >
                    <span style={{ color: isActive ? '#7C3AED' : '#9CA3AF', display: 'flex' }}>{domain.icon}</span>
                    <span style={{ fontSize: '11px', color: isActive ? '#5B21B6' : 'var(--text-muted)', fontFamily: 'JetBrains Mono', fontWeight: isActive ? 600 : 400 }}>{domain.label}</span>
                    {isActive && <div style={{ marginLeft: 'auto', width: '5px', height: '5px', borderRadius: '50%', background: '#7C3AED' }} />}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsed domain indicator */}
      {collapsed && (
        <div style={{ padding: '10px 8px', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'center' }}>
          <div title={activeDomain} style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#7C3AED', boxShadow: '0 0 8px rgba(124,58,237,0.5)' }} />
        </div>
      )}

      {/* Footer Tools */}
      <div style={{ padding: '8px 10px 14px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <button
          onClick={toggleTheme}
          style={{ width: '100%', background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', gap: '6px', padding: collapsed ? '8px 0' : '7px 8px', borderRadius: '6px', cursor: 'pointer', transition: 'background 0.15s', justifyContent: collapsed ? 'center' : 'flex-start' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.06)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={13} color="var(--text-muted)" /> : <Moon size={13} color="var(--text-muted)" />}
          {!collapsed && <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono', whiteSpace: 'nowrap' }}>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
        </button>

        <NavLink to="/" style={{ textDecoration: 'none' }}>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: collapsed ? '8px 0' : '7px 8px', borderRadius: '6px', cursor: 'pointer', transition: 'background 0.15s', justifyContent: collapsed ? 'center' : 'flex-start' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.06)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            title={collapsed ? 'Back to landing' : undefined}
          >
            <ChevronLeft size={13} color="#9CA3AF" />
            {!collapsed && <span style={{ fontSize: '11px', color: '#9CA3AF', fontFamily: 'JetBrains Mono', whiteSpace: 'nowrap' }}>Back to landing</span>}
          </div>
        </NavLink>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
