import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  Gauge,
  Layers,
  Medal,
  NotebookText,
  ShoppingBasket,
  Trophy,
  Users,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAuth } from '../../context/AuthContext';
import { hasCouncilPermission, resolveCouncilRole } from '../../pages/SportsCity/Council/roleAccess';
import { CouncilPermission } from '../../pages/SportsCity/Council/types';

interface SportsCitySidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

interface NavItem {
  id: string;
  label: string;
  path: string;
  permission: CouncilPermission;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/sports-manage', permission: 'dashboard:view', icon: <Gauge className="w-5 h-5" /> },
  { id: 'bookings', label: 'Bookings', path: '/sports-manage/bookings', permission: 'bookings:view', icon: <ShoppingBasket className="w-5 h-5" /> },
  { id: 'tasks', label: 'Tasks', path: '/sports-manage/tasks', permission: 'tasks:view', icon: <ClipboardList className="w-5 h-5" /> },
  { id: 'points', label: 'Points', path: '/sports-manage/points', permission: 'points:view', icon: <Medal className="w-5 h-5" /> },
  { id: 'attendance', label: 'Attendance', path: '/sports-manage/attendance', permission: 'attendance:view', icon: <CalendarCheck className="w-5 h-5" /> },
  { id: 'teams', label: 'Teams', path: '/sports-manage/teams', permission: 'teams:view', icon: <Users className="w-5 h-5" /> },
  { id: 'events', label: 'Events', path: '/sports-manage/events', permission: 'events:view', icon: <Trophy className="w-5 h-5" /> },
  { id: 'payments', label: 'Payments', path: '/sports-manage/payments', permission: 'payments:view', icon: <CreditCard className="w-5 h-5" /> },
  { id: 'notifications', label: 'Notifications', path: '/sports-manage/notifications', permission: 'notifications:view', icon: <Bell className="w-5 h-5" /> },
  { id: 'reports', label: 'Reports', path: '/sports-manage/reports', permission: 'reports:view', icon: <Layers className="w-5 h-5" /> },
  { id: 'activity-log', label: 'Activity Log', path: '/sports-manage/activity-log', permission: 'activity:view', icon: <Activity className="w-5 h-5" /> },
  { id: 'facilities', label: 'Facilities', path: '/sports-manage/facilities', permission: 'bookings:view', icon: <NotebookText className="w-5 h-5" /> },
  { id: 'my-bookings', label: 'My Bookings', path: '/sports-manage/my-bookings', permission: 'bookings:view', icon: <ShoppingBasket className="w-5 h-5" /> },
];

export const SportsCitySidebar: React.FC<SportsCitySidebarProps> = ({ collapsed = false, onToggle }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const role = resolveCouncilRole(user);
  const visibleItems = navItems.filter((item) => hasCouncilPermission(role, item.permission));

  const isActive = (path: string) => {
    if (path === '/sports-manage') {
      return location.pathname === '/sports-manage';
    }

    return location.pathname.startsWith(path);
  };

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-gradient-to-b from-slate-900 via-gray-900 to-slate-900 border-r border-orange-900/30 shadow-2xl',
        'transition-all duration-300 ease-in-out flex-shrink-0',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="border-b border-orange-900/30 bg-gradient-to-r from-orange-600/10 to-red-600/10">
        <div className={cn('flex items-center gap-3 px-4 py-5', collapsed ? 'justify-center' : 'justify-between')}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            {!collapsed && (
              <div>
                <span className="font-black text-lg leading-none text-white uppercase tracking-wide">Sports Council</span>
                <p className="text-orange-400 text-[10px] leading-tight mt-0.5 font-bold">Role-Based Command</p>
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

      <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto overflow-x-hidden custom-scrollbar">
        {!collapsed && <p className="text-orange-500/60 text-[10px] font-black uppercase tracking-widest px-3 mb-4">Navigation</p>}

        {visibleItems.map((item) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold',
                'transition-all duration-200 group relative',
                active
                  ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-lg shadow-orange-600/50'
                  : 'text-gray-400 hover:text-white hover:bg-orange-600/10'
              )}
            >
              {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-orange-400 rounded-r-full shadow-lg shadow-orange-400/50" />}
              <div className={cn('flex-shrink-0 transition-transform duration-200', active ? 'scale-110' : 'group-hover:scale-110')}>
                {item.icon}
              </div>
              {!collapsed && <span className="flex-1 text-left truncate uppercase tracking-wide">{item.label}</span>}
              {collapsed && (
                <div className="absolute left-full ml-3 px-3 py-2 bg-gradient-to-r from-orange-600 to-red-600 text-white text-xs font-bold rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl">
                  {item.label}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="px-3 pb-3">
          <div className="bg-gradient-to-br from-orange-600/20 to-red-600/20 rounded-xl p-4 border border-orange-600/30">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-xs font-black text-orange-400 uppercase tracking-wide">Active Role</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400 font-semibold">Role</span>
                <span className="text-xs text-white font-bold">{role}</span>
              </div>
            </div>
          </div>
        </div>
      )}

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
