import React, { useState } from 'react';
import { SportsCitySidebar } from './SportsCitySidebar';

interface SportsCityLayoutProps {
  children: React.ReactNode;
}

export const SportsCityLayout: React.FC<SportsCityLayoutProps> = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-gradient-to-br from-orange-50 via-white to-red-50">
      <SportsCitySidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
};
