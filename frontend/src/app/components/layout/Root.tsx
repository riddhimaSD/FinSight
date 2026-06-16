import React, { useState } from 'react';
import { Outlet } from 'react-router';
import Sidebar from './Sidebar';
import { DomainProvider } from '../../context/DomainContext';

const Root: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <DomainProvider>
        <div
          style={{
            display: 'flex',
            height: '100vh',
            background: 'var(--bg-page)',
            color: 'var(--text-main)',
            fontFamily: 'Inter, sans-serif',
            overflow: 'hidden',
          }}
        >
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed(prev => !prev)}
          />
          <main style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <Outlet />
          </main>
        </div>
      </DomainProvider>
  );
};

export default Root;
