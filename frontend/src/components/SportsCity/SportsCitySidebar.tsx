import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Layers,
  Megaphone,
  CalendarDays,
  ShoppingBasket,
  Trophy,
  Users,
  UserCircle2,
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
  presidentOnly?: boolean;
}

const navItems: NavItem[] = [
  { id: 'bookings', label: 'Booking Desk', path: '/sports-manage/bookings', permission: 'bookings:view', icon: <ShoppingBasket className="w-5 h-5" /> },
  { id: 'members', label: 'Member Hub', path: '/sports-manage/members', permission: 'members:view', icon: <Users className="w-5 h-5" /> },
  { id: 'tasks', label: 'Task Board', path: '/sports-manage/tasks', permission: 'tasks:view', icon: <ClipboardList className="w-5 h-5" /> },
  { id: 'announcements', label: 'Announcements', path: '/sports-manage/announcements', permission: 'announcements:view', icon: <Megaphone className="w-5 h-5" /> },
  { id: 'meetings', label: 'Meetings', path: '/sports-manage/meetings', permission: 'meetings:view', icon: <CalendarDays className="w-5 h-5" /> },
  { id: 'sports', label: 'Sports Setup', path: '/sports-manage/sports', permission: 'sports:view', icon: <Trophy className="w-5 h-5" /> },
  { id: 'reports', label: 'Reports', path: '/sports-manage/reports', permission: 'reports:view', icon: <Layers className="w-5 h-5" /> },
  { id: 'profile', label: 'Profile', path: '/sports-manage/profile', permission: 'profile:view', icon: <UserCircle2 className="w-5 h-5" /> },
];

const presidentLinks: NavItem[] = [
  { id: 'leadership', label: 'Leadership Dashboard', path: '/team-management/president', permission: 'profile:view', icon: <UserCircle2 className="w-5 h-5" />, presidentOnly: true },
];

export const SportsCitySidebar: React.FC<SportsCitySidebarProps> = ({ collapsed = false, onToggle }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const role = resolveCouncilRole(user);
  const visibleItems = navItems.filter((item) => hasCouncilPermission(role, item.permission));
  const visiblePresidentItems = presidentLinks.filter((item) => role === 'President' && item.presidentOnly);

  const isActive = (path: string) => {
    return location.pathname.startsWith(path);
  };

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-white border-r border-slate-200 shadow-sm relative',
        'transition-all duration-300 ease-in-out flex-shrink-0 z-50',
        collapsed ? 'w-20' : 'w-72'
      )}
    >
      <div className="h-20 flex items-center justify-between px-6 border-b border-slate-100">
        <div className={cn('flex items-center gap-3', collapsed ? 'justify-center w-full' : '')}>
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0">
            <Trophy className="w-5 h-5 text-orange-600" />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-lg text-slate-800 truncate tracking-tight">Sports Council</span>
              <span className="text-xs text-slate-500 truncate font-medium">Student Portal</span>
            </div>
          )}
        </div>
        {!collapsed && onToggle && (
          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
      </div>

      {collapsed && onToggle && (
        <button
          onClick={onToggle}
          className="absolute -right-3 top-24 w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 shadow-sm transition-colors z-50"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      <div className="flex-1 overflow-y-auto py-6 px-3 custom-scrollbar">
        {!collapsed && (
          <div className="px-3 mb-3">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Main Navigation</p>
          </div>
        )}
        <nav className="space-y-1.5">
          {visibleItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold',
                  'transition-all duration-200 group relative',
                  active
                    ? 'bg-orange-50 text-orange-600'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                )}
              >
                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-orange-600 rounded-r-full" />
                )}
                <div className={cn(
                  'flex-shrink-0',
                  active ? 'text-orange-600' : 'text-slate-400 group-hover:text-slate-600'
                )}>
                  {item.icon}
                </div>
                {!collapsed && (
                  <span className="flex-1 text-left truncate">{item.label}</span>
                )}
              </button>
            );
          })}
          {visiblePresidentItems.length > 0 && (
            <div className="pt-3 mt-3 border-t border-slate-100">
              <p className="px-3 mb-2 text-xs font-bold text-slate-400 uppercase tracking-wider">President Access</p>
              {visiblePresidentItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.path)}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold',
                      'transition-all duration-200 group relative',
                      active
                        ? 'bg-orange-50 text-orange-600'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    )}
                  >
                    {active && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-orange-600 rounded-r-full" />
                    )}
                    <div className={cn('flex-shrink-0', active ? 'text-orange-600' : 'text-slate-400 group-hover:text-slate-600')}>
                      {item.icon}
                    </div>
                    {!collapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </nav>
      </div>

      {!collapsed && (
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-slate-600">{role ? role.substring(0, 2).toUpperCase() : 'U'}</span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-semibold text-slate-800 truncate">User</span>
              <span className="text-xs text-slate-500 truncate capitalize font-medium">{role?.replace('_', ' ') || 'Role'}</span>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 border-t border-slate-100">
        <button
          onClick={() => navigate('/')}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors group",
            collapsed && "justify-center"
          )}
          title={collapsed ? "Back to Home" : undefined}
        >
          <svg className="w-5 h-5 flex-shrink-0 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {!collapsed && <span>Back to Home</span>}
        </button>
      </div>
    </aside>
  );
};
