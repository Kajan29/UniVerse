import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { CalendarCheck2, ClipboardList, Megaphone, Trophy, UserCircle2, Users2 } from 'lucide-react';
import TeamModuleShell from './TeamModuleShell';
import { useAuth } from '../../context/AuthContext';
import { teamManagementService } from '../../services/teamManagementService';
import type { JoinRequest, LeaderboardItem, TeamAnnouncement, TeamBooking, TeamMatch, TeamMember } from '../../types/teamManagement';
import TeamDetails from './components/TeamDetails';
import Announcement from './components/Announcement';
import ProfileManager from './components/ProfileManager';
import PresidentSidebar from './components/PresidentSidebar';

const statusClass: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-700',
  Approved: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
};

type CoachTab = 'requests' | 'bookings' | 'team' | 'announcement' | 'matches' | 'leaderboard' | 'profile';

const navItems: Array<{
  id: CoachTab;
  label: string;
  description: string;
  icon: typeof Trophy;
}> = [
  { id: 'requests', label: 'Join Requests', description: 'Manage new student entries', icon: ClipboardList },
  { id: 'bookings', label: 'Captain Bookings', description: 'View captain slot history', icon: CalendarCheck2 },
  { id: 'team', label: 'Team Details', description: 'Manage roster and points', icon: Users2 },
  { id: 'announcement', label: 'Announcements', description: 'Broadcast to full team', icon: Megaphone },
  { id: 'matches', label: 'Match Schedule', description: 'View all match fixtures', icon: CalendarCheck2 },
  { id: 'leaderboard', label: 'Player Performance', description: 'Rank and points table', icon: Trophy },
  { id: 'profile', label: 'Profile', description: 'Edit personal account', icon: UserCircle2 },
];

const activeTabCopy: Record<CoachTab, { heading: string; summary: string }> = {
  requests: {
    heading: 'Student Intake Desk',
    summary: 'Review and manage all incoming join requests for your team.',
  },
  bookings: {
    heading: 'President Booking Tracker',
    summary: 'Monitor submitted captain booking records and their status.',
  },
  team: {
    heading: 'Leadership Roster Control',
    summary: 'President-managed team details and player performance points.',
  },
  announcement: {
    heading: 'Team Broadcast Desk',
    summary: 'Post official announcements visible to all team roles.',
  },
  matches: {
    heading: 'Match Schedule Board',
    summary: 'Track all planned and approved team match fixtures.',
  },
  leaderboard: {
    heading: 'Player Performance Table',
    summary: 'Review ranking and points assigned across your roster.',
  },
  profile: {
    heading: 'Leadership Profile Settings',
    summary: 'Update your profile and account preferences.',
  },
};

export default function PresidentDashboardPage() {
  const { user } = useAuth();
  const isApproverRole = user?.teamRole === 'President' || user?.teamRole === 'Secretary';
  const hasDashboardAccess = isApproverRole || user?.teamRole === 'Coach';

  if (!hasDashboardAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  const [activeTab, setActiveTab] = useState<CoachTab>('requests');

  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [teamBookings, setTeamBookings] = useState<TeamBooking[]>([]);
  const [matches, setMatches] = useState<TeamMatch[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [announcements, setAnnouncements] = useState<TeamAnnouncement[]>([]);
  const [loadWarning, setLoadWarning] = useState('');

  const teamId = user?.teamId;
  const userId = user?.id;

  const load = async () => {
    if (!teamId || !userId) return;
    const [r, membersList, teamBookingList, matchList, leaderboardList, announcementsList] = await Promise.allSettled([
      teamManagementService.getTeamJoinRequests(teamId),
      teamManagementService.getMembers(teamId, userId),
      teamManagementService.getBookings(teamId, userId),
      teamManagementService.getMatches(teamId, userId),
      teamManagementService.getLeaderboard(teamId, userId),
      teamManagementService.getAnnouncements(teamId, userId),
    ]);

    const failures = [r, membersList, teamBookingList, matchList, leaderboardList, announcementsList]
      .filter((result) => result.status === 'rejected');

    setLoadWarning(failures.length > 0 ? 'Some sections could not be loaded. Please refresh once.' : '');

    setRequests(r.status === 'fulfilled' ? r.value : []);
    setMembers(membersList.status === 'fulfilled' ? membersList.value : []);
    setTeamBookings(teamBookingList.status === 'fulfilled' ? teamBookingList.value : []);
    setMatches(matchList.status === 'fulfilled' ? matchList.value : []);
    setLeaderboard(leaderboardList.status === 'fulfilled' ? leaderboardList.value : []);
    setAnnouncements(announcementsList.status === 'fulfilled' ? announcementsList.value : []);
  };

  useEffect(() => {
    load();
  }, [teamId, userId]);

  const canManageJoinRequests = isApproverRole;
  const captainBookings = teamBookings.filter((booking) => booking.role === 'Captain' && booking.status === 'Approved');
  const pendingJoinRequests = requests.filter((request) => request.status === 'Pending');
  const dashboardTitle = 'President Leadership Dashboard';
  const dashboardSubtitle = 'Manage join requests, supervise team operations, and monitor bookings, matches, and announcements';

  return (
    <TeamModuleShell
      title={dashboardTitle}
      subtitle={dashboardSubtitle}
      showHeader={false}
      renderLeftSidebar={() => (
        <PresidentSidebar
          teamName={user?.teamName}
          activeTab={activeTab}
          navItems={navItems}
          onTabChange={setActiveTab}
          pendingRequests={pendingJoinRequests.length}
          captainBookings={captainBookings.length}
          teamMembers={members.length}
        />
      )}
    >
      <section className="min-w-0 space-y-4">
          <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 px-6 py-5 text-white shadow-xl shadow-indigo-200">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-blue-100">Active Workspace</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight">{activeTabCopy[activeTab].heading}</h2>
            <p className="mt-1 text-sm text-blue-100">{activeTabCopy[activeTab].summary}</p>
          </div>

          {loadWarning && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {loadWarning}
            </div>
          )}

          {activeTab === 'requests' && (
            <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">Join Requests</h3>
                  <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">New Student Intake Queue</p>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-400">
                  {requests.length} REQUESTS
                </div>
              </div>

              <div className="max-h-[520px] overflow-y-auto p-6 bg-slate-50/30">
              {!canManageJoinRequests && (
                <p className="text-sm text-amber-700 mb-4">Only team President can approve or reject new student join requests.</p>
              )}
              <div className="space-y-6">
                {requests.map((r, idx) => (
                  <div key={r.id} className="relative pl-8">
                    {idx !== requests.length - 1 && (
                      <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100" />
                    )}

                    <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center z-10">
                      <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                    </div>

                    <article className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:border-indigo-200 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{r.studentName}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{r.studentNumber} • {r.teamName || `Team #${r.teamId}`}</p>
                        </div>
                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wide ${statusClass[r.status] || 'bg-slate-100 text-slate-700'}`}>{r.status}</span>
                      </div>
                      {r.additionalInfo && <p className="text-sm mt-3 text-slate-700 leading-relaxed">{r.additionalInfo}</p>}
                      {r.status === 'Pending' && (
                        <div className="mt-3 flex gap-2">
                          <button
                            disabled={!canManageJoinRequests}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={async () => {
                              if (!userId || !canManageJoinRequests) return;
                              await teamManagementService.approveJoinRequest(r.id);
                              await load();
                            }}
                          >
                            Approve
                          </button>
                          <button
                            disabled={!canManageJoinRequests}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={async () => {
                              if (!userId || !canManageJoinRequests) return;
                              await teamManagementService.rejectJoinRequest(r.id);
                              await load();
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </article>
                  </div>
                ))}
                {requests.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Join Requests</p>
                    <p className="text-xs text-slate-400 mt-1 font-medium">Incoming student requests will appear here.</p>
                  </div>
                )}
              </div>
              </div>
            </section>
          )}

          {activeTab === 'bookings' && (
            <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">Captain Booking Details</h3>
                  <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Confirmed Venue Allocation Timeline</p>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-400">
                  {captainBookings.length} BOOKINGS
                </div>
              </div>

              <div className="max-h-[520px] overflow-y-auto p-6 bg-slate-50/30">
                <div className="space-y-6">
                  {captainBookings.length > 0 ? (
                    captainBookings.map((b, idx) => (
                      <div key={b.id} className="relative pl-8">
                        {idx !== captainBookings.length - 1 && (
                          <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100" />
                        )}

                        <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center z-10">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        </div>

                        <article className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:border-indigo-200 transition-colors">
                          <div className="flex items-start gap-3">
                            <div className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-2 min-w-[86px] text-center">
                              <p className="text-[9px] font-black uppercase tracking-[0.12em] text-blue-700">Date</p>
                              <p className="mt-1 text-xs font-black text-slate-900">
                                {new Date(b.date).toLocaleDateString([], { day: '2-digit', month: 'short' })}
                              </p>
                              <p className="text-[10px] text-slate-500">{new Date(b.date).toLocaleDateString([], { weekday: 'short' })}</p>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between mb-2 gap-3">
                                <div className="text-[11px] font-bold text-slate-900 uppercase tracking-tight truncate">{b.facilityName}</div>
                                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full border ${statusClass[b.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                                  {b.status}
                                </span>
                              </div>
                              <p className="text-sm text-slate-700 leading-relaxed">Match: {b.matchTitle}</p>
                              <p className="text-[11px] text-slate-500 mt-2 font-medium">
                                Time: {b.startTime.slice(0, 5)}-{b.endTime.slice(0, 5)}
                              </p>
                            </div>
                          </div>
                        </article>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Captain Bookings</p>
                      <p className="text-xs text-slate-400 mt-1 font-medium">Captain booking records will appear here once requests are submitted.</p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'team' && teamId && userId && (
            <TeamDetails
              members={members}
              teamId={teamId}
              teamName={user?.teamName}
              actorUserId={userId}
              actorRole={user?.teamRole}
              onPointsUpdated={load}
            />
          )}

          {activeTab === 'announcement' && teamId && userId && (
            <Announcement
              teamId={teamId}
              userId={userId}
              announcements={announcements}
              onPosted={load}
            />
          )}

          {activeTab === 'matches' && (
            <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">Match Schedule</h3>
                  <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Scheduled & Confirmed Match Timeline</p>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-400">
                  {matches.length} MATCHES
                </div>
              </div>

              <div className="max-h-[520px] overflow-y-auto p-6 bg-slate-50/30">
                <div className="space-y-6">
                  {matches.length > 0 ? (
                    matches.map((m, idx) => (
                      <div key={m.id} className="relative pl-8">
                        {idx !== matches.length - 1 && (
                          <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100" />
                        )}

                        <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center z-10">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        </div>

                        <article className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:border-indigo-200 transition-colors">
                          <div className="flex items-center justify-between mb-2 gap-3">
                            <div className="text-[11px] font-bold text-slate-900 uppercase tracking-tight">{m.matchTitle}</div>
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full border ${statusClass[m.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                              {m.status}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 leading-relaxed">Opponent: {m.opponent}</p>
                          <p className="text-[11px] text-slate-500 mt-2 font-medium">
                            {new Date(m.matchDate).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                          </p>
                        </article>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Match Schedule</p>
                      <p className="text-xs text-slate-400 mt-1 font-medium">Match details will appear here once fixtures are created.</p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'leaderboard' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/40 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">Player Performance</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Overall member ranking by performance points</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">Total Players</p>
                  <p className="text-sm font-bold text-indigo-600">{leaderboard.length}</p>
                </div>
              </div>

              <div className="p-4 space-y-2">
                {leaderboard.map((item) => {
                  const rankTone =
                    item.rank === 1
                      ? 'bg-yellow-50 text-yellow-700 border-yellow-100'
                      : item.rank === 2
                      ? 'bg-slate-100 text-slate-700 border-slate-200'
                      : item.rank === 3
                      ? 'bg-amber-50 text-amber-700 border-amber-100'
                      : 'bg-white text-slate-600 border-slate-200';

                  return (
                    <div
                      key={item.userId}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`inline-flex items-center justify-center h-7 min-w-7 px-2 rounded-lg text-xs font-black border ${rankTone}`}>
                          #{item.rank}
                        </span>
                        <span className="truncate font-semibold text-slate-700">{item.name}</span>
                      </div>
                      <span className="font-black text-slate-900">{item.points} pts</span>
                    </div>
                  );
                })}
                {leaderboard.length === 0 && <p className="text-sm text-slate-500">No leaderboard records available.</p>}
              </div>
            </section>
          )}

          {activeTab === 'profile' && (
            <section>
              <ProfileManager />
            </section>
          )}
      </section>
    </TeamModuleShell>
  );
}
