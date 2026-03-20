import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { cn } from '../../utils/cn';

interface SportsCitySidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

const navItems = [
  { 
    id: 'dashboard', 
    label: 'Dashboard', 
    path: '/sports-manage',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    )
  },
  { 
    id: 'facilities', 
    label: 'Facilities', 
    path: '/sports-manage/facilities',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    )
  },
  { 
    id: 'bookings', 
    label: 'My Bookings', 
    path: '/sports-manage/my-bookings',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    )
  },
  { 
    id: 'teams', 
    label: 'Teams', 
    path: '/sports-manage/teams',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    )
  },
  { 
    id: 'players', 
    label: 'Players', 
    path: '/sports-manage/players',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    )
  },
  { 
    id: 'performance', 
    label: 'Performance', 
    path: '/sports-manage/performance',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    )
  },
  { 
    id: 'history', 
    label: 'History', 
    path: '/sports-manage/history',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )
  },
];

export const SportsCitySidebar: React.FC<SportsCitySidebarProps> = ({ 
  collapsed = false, 
  onToggle 
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/sports-manage') {
      return location.pathname === '/sports-manage';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-gradient-to-b from-slate-900 via-gray-900 to-slate-900 border-r border-orange-900/30 shadow-2xl",
        "transition-all duration-300 ease-in-out flex-shrink-0",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Logo Section */}
      <div className="border-b border-orange-900/30 bg-gradient-to-r from-orange-600/10 to-red-600/10">
        <div className={cn(
          "flex items-center gap-3 px-4 py-5",
          collapsed ? "justify-center" : "justify-between"
        )}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            {!collapsed && (
              <div>
                <span className="font-black text-lg leading-none text-white uppercase tracking-wide">
                  Sports Hub
                </span>
                <p className="text-orange-400 text-[10px] leading-tight mt-0.5 font-bold">
                  Facility Management
                </p>
              </div>
            )}
          </div>
          {!collapsed && onToggle && (
            <button
              onClick={onToggle}
              className="w-7 h-7 rounded-lg flex items-center justify-center bg-orange-600/20 text-orange-400 hover:text-white hover:bg-orange-600 transition-all duration-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Expand button when collapsed */}
      {collapsed && onToggle && (
        <button
          onClick={onToggle}
          className="mx-auto mt-4 w-10 h-10 rounded-xl flex items-center justify-center text-orange-400 hover:text-white hover:bg-orange-600 transition-all duration-200 bg-orange-600/20"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* Navigation Items */}
      <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto overflow-x-hidden custom-scrollbar">
        {!collapsed && (
          <p className="text-orange-500/60 text-[10px] font-black uppercase tracking-widest px-3 mb-4">
            Navigation
          </p>
        )}
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold",
                "transition-all duration-200 group relative",
                active
                  ? "bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-lg shadow-orange-600/50"
                  : "text-gray-400 hover:text-white hover:bg-orange-600/10"
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-orange-400 rounded-r-full shadow-lg shadow-orange-400/50" />
              )}
              <div className={cn(
                "flex-shrink-0 transition-transform duration-200",
                active ? "scale-110" : "group-hover:scale-110"
              )}>
                {item.icon}
              </div>
              {!collapsed && (
                <span className="flex-1 text-left truncate uppercase tracking-wide">
                  {item.label}
                </span>
              )}
              {collapsed && (
                <div className="absolute left-full ml-3 px-3 py-2 bg-gradient-to-r from-orange-600 to-red-600 text-white text-xs font-bold rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl">
                  {item.label}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quick Stats Section */}
      {!collapsed && (
        <div className="px-3 pb-3">
          <div className="bg-gradient-to-br from-orange-600/20 to-red-600/20 rounded-xl p-4 border border-orange-600/30">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-xs font-black text-orange-400 uppercase tracking-wide">
                Active Session
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400 font-semibold">Status</span>
                <span className="text-xs text-white font-bold">Online</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Section */}
      <div className="px-3 pb-4 border-t border-orange-900/30 pt-3 bg-gradient-to-r from-orange-600/5 to-red-600/5">
        <button
          onClick={() => navigate('/')}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-gray-400 hover:bg-red-600/20 hover:text-red-400 transition-all duration-200 group"
        >
          <svg className="w-5 h-5 flex-shrink-0 group-hover:-translate-x-1 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {!collapsed && <span className="uppercase tracking-wide">Back to Home</span>}
        </button>
      </div>
    </aside>
  );
};
