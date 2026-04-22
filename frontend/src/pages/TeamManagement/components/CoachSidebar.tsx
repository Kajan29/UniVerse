import { ArrowLeft, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type CoachTab = 'requests' | 'bookings' | 'team' | 'announcement' | 'matches' | 'leaderboard' | 'profile';

interface CoachSidebarItem {
  id: CoachTab;
  label: string;
  description: string;
  icon: LucideIcon;
}

interface CoachSidebarProps {
  teamName?: string | null;
  activeTab: CoachTab;
  navItems: CoachSidebarItem[];
  onTabChange: (tab: CoachTab) => void;
  pendingRequests: number;
  captainBookings: number;
  teamMembers: number;
}

const navItemStyle = (active: boolean) =>
  `w-full text-left px-4 py-3 rounded-lg transition-all duration-200 ${
    active
      ? 'bg-primary/15 text-primary font-medium shadow-sm'
      : 'text-slate-500 hover:bg-primary/10 hover:text-primary'
  }`;

export default function CoachSidebar({
  teamName,
  activeTab,
  navItems,
  onTabChange,
  pendingRequests,
  captainBookings,
  teamMembers,
}: CoachSidebarProps) {
  const navigate = useNavigate();

  const teamInitials = (teamName || 'TW')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'TW';

  return (
    <aside className="w-full lg:w-72 bg-card h-full flex flex-col">
      <div className="p-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-primary/10 text-primary grid place-items-center text-lg font-extrabold">
            {teamInitials}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{teamName || 'Team Workspace'}</p>
            <p className="text-sm text-slate-500 truncate">Coach Console</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;

          return (
            <button key={item.id} className={navItemStyle(active)} onClick={() => onTabChange(item.id)}>
              <div className="flex items-center gap-3">
                <Icon size={18} className={active ? 'text-primary' : 'text-slate-400'} />
                <div>
                  <p className={`text-base leading-tight ${active ? 'text-primary font-semibold' : 'text-slate-700 font-medium'}`}>
                    {item.label}
                  </p>
                  <p className="text-xs mt-1 text-slate-500">{item.description}</p>
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="px-4 pb-3 border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-full flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft size={16} />
          Back
        </button>
      </div>

      <div className="p-4 border-t border-slate-200 space-y-2">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Quick Stats</p>
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">Pending Requests</span>
          <span className="font-semibold text-slate-900">{pendingRequests}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">Captain Bookings</span>
          <span className="font-semibold text-cyan-600">{captainBookings}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">Team Members</span>
          <span className="font-semibold text-slate-900">{teamMembers}</span>
        </div>
      </div>
    </aside>
  );
}
