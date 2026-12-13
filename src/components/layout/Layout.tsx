import React from 'react';
import Sidebar from './Sidebar';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div
      className="min-h-screen"
      style={{ background: 'var(--bg-primary)' }}
    >
      <Sidebar />

      {/* No left margin on mobile; only on lg+ when sidebar is visible */}
      <main className="min-h-screen min-w-0 overflow-x-hidden transition-all duration-300 lg:ml-[260px]">
        {children}
      </main>
    </div>
  );
};

export default Layout;