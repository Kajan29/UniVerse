import { ArrowLeft, CalendarCheck2, BellRing, Medal, Trophy, Users2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type MemberTab = 'members' | 'leaderboard' | 'announcements' | 'matches' | 'bookings' | 'profile';

interface MemberSidebarItem {
  id: MemberTab;
  label: string;
  hint: string;
}

interface MemberSidebarProps {
  teamName?: string | null;
  activeTab: MemberTab;
  navItems: MemberSidebarItem[];
  onTabChange: (tab: MemberTab) => void;
  teamSize: number;
  myPoints: number;
  myRank?: number;
  approvedMatches: number;
  announcementsCount: number;
}

const navItemStyle = (active: boolean) =>
  `w-full text-left px-4 py-3 rounded-lg transition-all duration-200 ${
    active
      ? 'bg-primary/15 text-primary font-medium shadow-sm'
      : 'text-slate-500 hover:bg-primary/10 hover:text-primary'
  }`;

export default function MemberSidebar({
  teamName,
  activeTab,
  navItems,
  onTabChange,
  teamSize,
  myPoints,
  myRank,
  approvedMatches,
  announcementsCount,
}: MemberSidebarProps) {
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
            <p className="text-sm text-slate-500 truncate">Member Workspace</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button key={item.id} type="button" onClick={() => onTabChange(item.id)} className={navItemStyle(active)}>
              <div>
                <p className={`text-base leading-tight ${active ? 'text-primary font-semibold' : 'text-slate-700 font-medium'}`}>{item.label}</p>
                <p className="text-xs mt-1 text-slate-500">{item.hint}</p>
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
          <span className="text-slate-500 inline-flex items-center gap-1.5"><Users2 size={14} /> Team Size</span>
          <span className="font-semibold text-slate-900">{teamSize}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500 inline-flex items-center gap-1.5"><Trophy size={14} /> My Points</span>
          <span className="font-semibold text-indigo-600">{myPoints}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500 inline-flex items-center gap-1.5"><Medal size={14} /> My Rank</span>
          <span className="font-semibold text-slate-900">{myRank ? `#${myRank}` : '-'}</span>
        </div>
        <div className="pt-2 space-y-2 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 border border-emerald-100">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold"><CalendarCheck2 size={13} /> Approved Matches</span>
            <span className="font-black text-emerald-700">{approvedMatches}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 border border-amber-100">
            <span className="inline-flex items-center gap-1.5 text-amber-700 font-bold"><BellRing size={13} /> Announcements</span>
            <span className="font-black text-amber-700">{announcementsCount}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
