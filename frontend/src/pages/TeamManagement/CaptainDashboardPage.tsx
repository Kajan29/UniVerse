import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { CalendarCheck2, Megaphone, Trophy, UserCircle2, Users2 } from 'lucide-react';
import TeamModuleShell from './TeamModuleShell';
import { useAuth } from '../../context/AuthContext';
import { teamManagementService } from '../../services/teamManagementService';
import type { FacilityOption, TeamAnnouncement, TeamBooking, TeamInfo, TeamMatch, TeamMember } from '../../types/teamManagement';
import CreateMatch from './components/CreateMatch';
import TeamDetails from './components/TeamDetails';
import Announcement from './components/Announcement';
import FacilityBooking from './components/FacilityBooking';
import ProfileManager from './components/ProfileManager';
import CaptainSidebar from './components/CaptainSidebar';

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
    <TeamModuleShell
      title="Captain Module"
      subtitle="Create match, book sport facilities, view team, post announcements, and manage profile"
      showHeader={false}
      renderLeftSidebar={() => (
        <CaptainSidebar
          teamName={team?.name}
          activeTab={activeTab}
          navItems={navItems}
          onTabChange={setActiveTab}
          pendingMatches={matches.filter((m) => m.status === 'Pending Booking').length}
          confirmedBookings={bookings.filter((b) => b.status === 'Approved').length}
          teamMembers={members.length}
        />
      )}
    >
      <section className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Active Workspace</p>
                <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900">{activeTabCopy[activeTab].heading}</h2>
                <p className="mt-1 text-sm text-slate-500">{activeTabCopy[activeTab].summary}</p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-700">Live System</span>
              </div>
            </div>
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
              teamName={team?.name || user?.teamName}
              currentCaptainUserId={team?.captainUserId ?? userId}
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
    </TeamModuleShell>
  );
}
