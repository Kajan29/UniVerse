import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { CalendarCheck2, Megaphone, Shield, Trophy, UserCircle2, Users2 } from 'lucide-react';
import TeamModuleShell from './TeamModuleShell';
import { useAuth } from '../../context/AuthContext';
import { teamManagementService } from '../../services/teamManagementService';
import type { FacilityOption, TeamAnnouncement, TeamBooking, TeamInfo, TeamMatch, TeamMember } from '../../types/teamManagement';
import CreateMatch from './components/CreateMatch';
import TeamDetails from './components/TeamDetails';
import Announcement from './components/Announcement';
import FacilityBooking from './components/FacilityBooking';
import ProfileManager from './components/ProfileManager';

type CaptainTab = 'match' | 'booking' | 'team' | 'announcement' | 'profile';

const navItems: Array<{
  id: CaptainTab;
  label: string;
  description: string;
  icon: typeof Trophy;
}> = [
  { id: 'match', label: 'Create Match', description: 'Plan upcoming fixtures', icon: Trophy },
  { id: 'booking', label: 'Facility Booking', description: 'Reserve team slots', icon: CalendarCheck2 },
  { id: 'team', label: 'Team Details', description: 'View roster details', icon: Users2 },
  { id: 'announcement', label: 'Announcements', description: 'Post team updates', icon: Megaphone },
  { id: 'profile', label: 'Profile', description: 'Manage your account', icon: UserCircle2 },
];

const activeTabCopy: Record<CaptainTab, { heading: string; summary: string }> = {
  match: {
    heading: 'Match Command Center',
    summary: 'Create and configure match requests before sending booking tasks.',
  },
  booking: {
    heading: 'Facility Reservation Hub',
    summary: 'Create and manage directly confirmed team facility sessions.',
  },
  team: {
    heading: 'Squad Intelligence',
    summary: 'Review current members and monitor team composition.',
  },
  announcement: {
    heading: 'Team Broadcast Desk',
    summary: 'Send official notes and updates to all teammates.',
  },
  profile: {
    heading: 'Captain Profile Settings',
    summary: 'Update account details and personal profile data.',
  },
};

const navItemStyle = (active: boolean) =>
  `w-full text-left p-4 rounded-2xl border transition-all ${
    active
      ? 'border-orange-500 bg-orange-500 text-white shadow-lg shadow-orange-200'
      : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50/40'
  }`;

export default function CaptainDashboardPage() {
  const { user } = useAuth();
  if (user?.teamRole !== 'Captain') {
    return <Navigate to="/dashboard" replace />;
  }

  const [activeTab, setActiveTab] = useState<CaptainTab>('match');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [team, setTeam] = useState<TeamInfo | null>(null);
  const [matches, setMatches] = useState<TeamMatch[]>([]);
  const [bookings, setBookings] = useState<TeamBooking[]>([]);
  const [facilities, setFacilities] = useState<FacilityOption[]>([]);
  const [announcements, setAnnouncements] = useState<TeamAnnouncement[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<number | undefined>();

  const teamId = user?.teamId;
  const userId = user?.id;

  const load = async () => {
    if (!teamId || !userId) return;
    const [m0, m1, m2, m3, m4, m5] = await Promise.all([
      teamManagementService.getTeamById(teamId, userId),
      teamManagementService.getMembers(teamId, userId),
      teamManagementService.getMatches(teamId, userId),
      teamManagementService.getBookings(teamId, userId),
      teamManagementService.getAnnouncements(teamId, userId),
      teamManagementService.getCaptainFacilities(teamId, userId),
    ]);
    setTeam(m0);
    setMembers(m1);
    setMatches(m2);
    setBookings(m3);
    setAnnouncements(m4);
    setFacilities(m5);
    setSelectedMatchId((current) => {
      if (current && m2.some((m) => m.id === current && m.status === 'Pending Booking')) return current;
      const nextPending = m2.find((m) => m.status === 'Pending Booking');
      return nextPending?.id;
    });
  };

  useEffect(() => {
    load();
  }, [teamId, userId]);

  return (
    <TeamModuleShell title="Captain Module" subtitle="Create match, book sport facilities, view team, post announcements, and manage profile">
      <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-6 items-start">
        <aside className="lg:sticky lg:top-24 space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-orange-500 text-white grid place-items-center">
                <Shield size={18} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Captain Console</p>
                <p className="text-sm font-bold text-slate-900">{team?.name || 'Team Workspace'}</p>
              </div>
            </div>
            <div className="space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button key={item.id} className={navItemStyle(active)} onClick={() => setActiveTab(item.id)}>
                    <div className="flex items-start gap-3">
                      <Icon size={18} className={active ? 'text-amber-300 mt-0.5' : 'text-slate-400 mt-0.5'} />
                      <div>
                        <p className={`text-xs font-black uppercase tracking-[0.12em] ${active ? 'text-white' : 'text-slate-800'}`}>{item.label}</p>
                        <p className={`text-[11px] mt-1 ${active ? 'text-slate-300' : 'text-slate-500'}`}>{item.description}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">Quick Stats</p>
            <div className="space-y-2 text-sm font-semibold">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-slate-500">Pending Matches</span>
                <span className="text-slate-900">{matches.filter((m) => m.status === 'Pending Booking').length}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-slate-500">Confirmed Bookings</span>
                <span className="text-emerald-600">{bookings.filter((b) => b.status === 'Approved').length}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-slate-500">Team Members</span>
                <span className="text-slate-900">{members.length}</span>
              </div>
            </div>
          </div>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="rounded-3xl bg-gradient-to-r from-orange-500 via-orange-500 to-amber-500 px-6 py-5 text-white shadow-xl shadow-orange-200">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-orange-100">Active Workspace</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight">{activeTabCopy[activeTab].heading}</h2>
            <p className="mt-1 text-sm text-orange-100">{activeTabCopy[activeTab].summary}</p>
          </div>

          {teamId && userId && activeTab === 'match' && (
            <CreateMatch
              teamId={teamId}
              userId={userId}
              sportType={team?.sportType || ''}
              onCreated={(created) => {
                setSelectedMatchId(created.id);
                setActiveTab('booking');
                load();
              }}
            />
          )}

          {teamId && userId && activeTab === 'booking' && (
            <FacilityBooking
              teamId={teamId}
              userId={userId}
              sportType={team?.sportType || ''}
              matches={matches}
              facilities={facilities}
              bookings={bookings}
              selectedMatchId={selectedMatchId}
              onBooked={load}
            />
          )}

          {teamId && userId && activeTab === 'team' && (
            <TeamDetails
              members={members}
              teamId={teamId}
              actorUserId={userId}
              actorRole={user?.teamRole}
              onPointsUpdated={load}
            />
          )}

          {teamId && userId && activeTab === 'announcement' && (
            <Announcement teamId={teamId} userId={userId} announcements={announcements} onPosted={load} />
          )}

          {activeTab === 'profile' && <ProfileManager />}
        </section>
      </div>
    </TeamModuleShell>
  );
}
