import React, { useState } from 'react';
import { SportsCitySidebar } from './SportsCitySidebar';

interface SportsCityLayoutProps {
  children: React.ReactNode;
}

export const SportsCityLayout: React.FC<SportsCityLayoutProps> = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <SportsCitySidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl p-4 md:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};
