import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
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

const tabStyle = (active: boolean) =>
  `px-3 py-1.5 rounded-lg text-sm font-medium ${active ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`;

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
      <div className="flex flex-wrap gap-2 mb-4">
        <button className={tabStyle(activeTab === 'match')} onClick={() => setActiveTab('match')}>Create Match</button>
        <button className={tabStyle(activeTab === 'booking')} onClick={() => setActiveTab('booking')}>Facility Booking</button>
        <button className={tabStyle(activeTab === 'team')} onClick={() => setActiveTab('team')}>Team Details</button>
        <button className={tabStyle(activeTab === 'announcement')} onClick={() => setActiveTab('announcement')}>Announcements</button>
        <button className={tabStyle(activeTab === 'profile')} onClick={() => setActiveTab('profile')}>Profile</button>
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

      {activeTab === 'team' && <TeamDetails members={members} />}

      {teamId && userId && activeTab === 'announcement' && (
        <Announcement teamId={teamId} userId={userId} announcements={announcements} onPosted={load} />
      )}

      {activeTab === 'profile' && <ProfileManager />}
    </TeamModuleShell>
  );
}
