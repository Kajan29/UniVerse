import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BellRing, CalendarCheck2, Medal, Trophy, Users2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { teamManagementService } from '../../services/teamManagementService';
import type { FacilityAvailability, FacilityOption, LeaderboardItem, TeamAnnouncement, TeamBooking, TeamMatch, TeamMember } from '../../types/teamManagement';
import TeamModuleShell from './TeamModuleShell';
import ProfileManager from './components/ProfileManager';
import TeamDetails from './components/TeamDetails';

type MemberTab = 'members' | 'leaderboard' | 'announcements' | 'matches' | 'bookings' | 'profile';

export default function MemberDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  if (user?.teamRole !== 'Member' && user?.teamRole !== 'NormalStudent') {
    return <Navigate to="/dashboard" replace />;
  }

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [announcements, setAnnouncements] = useState<TeamAnnouncement[]>([]);
  const [teamMatches, setTeamMatches] = useState<TeamMatch[]>([]);
  const [teamBookings, setTeamBookings] = useState<TeamBooking[]>([]);
  const [activeTab, setActiveTab] = useState<MemberTab>('members');
  const [facilityCatalog, setFacilityCatalog] = useState<FacilityOption[]>([]);
  const [availability, setAvailability] = useState<FacilityAvailability | null>(null);
  const [myBookings, setMyBookings] = useState<TeamBooking[]>([]);
  const [feedback, setFeedback] = useState('');
  const [bookingForm, setBookingForm] = useState({ sportType: 'Football', facilityId: 0, date: '', startTime: '10:00:00', endTime: '11:00:00' });

  const teamId = user?.teamId;
  const userId = user?.id;
  const isNormalStudent = user?.teamRole === 'NormalStudent';

  const loadStudentBookingData = async () => {
    if (!userId) return;
    const [facilities, mine] = await Promise.all([
      teamManagementService.getFacilityCatalog(bookingForm.sportType),
      teamManagementService.getMyFacilityBookings(userId),
    ]);
    setFacilityCatalog(facilities);
    setMyBookings(mine);
  };

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      if (teamId && !isNormalStudent) {
        const [m, l, a, matches, bookings] = await Promise.all([
          teamManagementService.getMembers(teamId, userId),
          teamManagementService.getLeaderboard(teamId, userId),
          teamManagementService.getAnnouncements(teamId, userId),
          teamManagementService.getMatches(teamId, userId),
          teamManagementService.getBookings(teamId, userId),
        ]);
        setMembers(m);
        setLeaderboard(l);
        setAnnouncements(a);
        setTeamMatches(matches);
        setTeamBookings(bookings);
      }
      await loadStudentBookingData();
    };
    load();
  }, [teamId, userId, isNormalStudent, bookingForm.sportType]);

  useEffect(() => {
    const loadAvailability = async () => {
      if (!userId || !bookingForm.facilityId || !bookingForm.date) {
        setAvailability(null);
        return;
      }

      const result = await teamManagementService.getFacilityAvailability({
        facilityId: bookingForm.facilityId,
        date: bookingForm.date,
        actorUserId: userId,
      });
      setAvailability(result);
    };

    loadAvailability();
  }, [bookingForm.facilityId, bookingForm.date, userId]);

  const slotBlocked = (() => {
    if (!availability) return false;
    return availability.blockedSlots.some((slot) => slot.startTime < bookingForm.endTime && bookingForm.startTime < slot.endTime);
  })();

  const pending = myBookings.filter((b) => b.status === 'Pending');
  const approved = myBookings.filter((b) => b.status === 'Approved');
  const rejected = myBookings.filter((b) => b.status === 'Rejected');
  const approvedTeamBookings = teamBookings.filter((b) => b.status === 'Approved');
  const approvedOrScheduledMatches = teamMatches.filter((m) => m.status === 'Scheduled' || m.status === 'Booked' || m.status === 'Approved');
  const upcomingApprovedTeamBookings = approvedTeamBookings
    .filter((booking) => new Date(`${booking.date}T${booking.startTime}`).getTime() >= Date.now())
    .sort((a, b) => new Date(`${a.date}T${a.startTime}`).getTime() - new Date(`${b.date}T${b.startTime}`).getTime());
  const nextApprovedBooking = upcomingApprovedTeamBookings[0];
  const rankByUserId = leaderboard.reduce<Record<number, number>>((acc, item) => {
    acc[item.userId] = item.rank;
    return acc;
  }, {});
  const myRank = userId ? leaderboard.find((item) => item.userId === userId)?.rank : undefined;
  const myPoints = userId ? leaderboard.find((item) => item.userId === userId)?.points ?? 0 : 0;

  const memberNavItems: Array<{ id: MemberTab; label: string; hint: string }> = [
    { id: 'members', label: 'Team Members', hint: 'View roster and points' },
    { id: 'leaderboard', label: 'Leaderboard', hint: 'Check ranks and scores' },
    { id: 'announcements', label: 'Announcements', hint: 'Coach and captain updates' },
    { id: 'matches', label: 'Approved Matches', hint: 'Match details timeline' },
    { id: 'bookings', label: 'Approved Bookings', hint: 'Facility approvals list' },
    { id: 'profile', label: 'Profile', hint: 'Edit member profile' },
  ];

  const activeTabCopy: Record<MemberTab, { heading: string; summary: string }> = {
    members: {
      heading: 'Team Members',
      summary: 'View all members with points and ranking positions.',
    },
    leaderboard: {
      heading: 'Performance Leaderboard',
      summary: 'Track overall ranking based on points earned.',
    },
    announcements: {
      heading: 'Team Announcements',
      summary: 'Read official coach and captain updates.',
    },
    matches: {
      heading: 'Approved Match Details',
      summary: 'Review created and approved match schedules.',
    },
    bookings: {
      heading: 'Approved Facility Bookings',
      summary: 'See approved slots and venue allocations.',
    },
    profile: {
      heading: 'Member Profile Settings',
      summary: 'Update your profile details and preferences.',
    },
  };

  return (
    <TeamModuleShell title={isNormalStudent ? 'Normal Student Dashboard' : 'Member Dashboard'} subtitle={isNormalStudent ? 'Book facilities with captain-priority slot visibility' : 'View team details, points, ranking, and announcements'}>
      {isNormalStudent && (
        <section className="mb-4 bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-semibold text-slate-800">Facility Booking</h2>
            <button
              onClick={() => navigate('/sports-manage/facilities')}
              className="text-sm px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50"
            >
              Open Facility Page
            </button>
          </div>
          <div className="grid md:grid-cols-6 gap-2">
            <input className="border rounded-lg px-3 py-2" value={bookingForm.sportType} onChange={(e) => setBookingForm((p) => ({ ...p, sportType: e.target.value }))} placeholder="Sport Type" />
            <select className="border rounded-lg px-3 py-2" value={bookingForm.facilityId} onChange={(e) => setBookingForm((p) => ({ ...p, facilityId: Number(e.target.value) }))}>
              <option value={0}>Select Facility</option>
              {facilityCatalog.map((f) => (
                <option key={f.id} value={f.id}>{f.name} ({f.sportType})</option>
              ))}
            </select>
            <input className="border rounded-lg px-3 py-2" type="date" value={bookingForm.date} onChange={(e) => setBookingForm((p) => ({ ...p, date: e.target.value }))} />
            <input className="border rounded-lg px-3 py-2" type="time" value={bookingForm.startTime.slice(0, 5)} onChange={(e) => setBookingForm((p) => ({ ...p, startTime: `${e.target.value}:00` }))} />
            <input className="border rounded-lg px-3 py-2" type="time" value={bookingForm.endTime.slice(0, 5)} onChange={(e) => setBookingForm((p) => ({ ...p, endTime: `${e.target.value}:00` }))} />
            <button
              className="bg-indigo-600 text-white rounded-lg px-3 py-2 disabled:opacity-60"
              disabled={!userId || !bookingForm.facilityId || !bookingForm.date || slotBlocked}
              onClick={async () => {
                if (!userId) return;
                setFeedback('');
                try {
                  await teamManagementService.createBookingRequest({
                    actorUserId: userId,
                    facilityId: bookingForm.facilityId,
                    sportType: bookingForm.sportType,
                    date: bookingForm.date,
                    startTime: bookingForm.startTime,
                    endTime: bookingForm.endTime,
                  });
                  setFeedback('Facility booked successfully.');
                  await loadStudentBookingData();
                } catch (err: any) {
                  setFeedback(err?.response?.data?.message || 'Booking failed.');
                }
              }}
            >
              Book
            </button>
          </div>

          {slotBlocked && <p className="text-sm text-rose-700 mt-2">Unavailable due to Captain booking.</p>}
          {feedback && <p className="text-sm text-slate-700 mt-2">{feedback}</p>}

          <div className="mt-3">
            <h3 className="font-semibold text-slate-700 mb-2">Blocked Slots</h3>
            <div className="space-y-1 text-sm">
              {(availability?.blockedSlots || []).map((slot, idx) => (
                <div key={`${slot.startTime}-${slot.endTime}-${idx}`} className="border rounded-lg px-3 py-2 flex justify-between">
                  <span>{slot.startTime.slice(0, 5)} - {slot.endTime.slice(0, 5)}</span>
                  <span>{slot.blockReason}</span>
                </div>
              ))}
              {(availability?.blockedSlots || []).length === 0 && <p className="text-slate-500">No blocked slots for selected date.</p>}
            </div>
          </div>

          <div className="mt-4 grid md:grid-cols-3 gap-3 text-sm">
            <div>
              <h4 className="font-semibold mb-2">Pending</h4>
              {pending.map((b) => <div key={b.id} className="border rounded-lg px-3 py-2 mb-1">{b.facilityName} {new Date(b.date).toLocaleDateString()} {b.startTime.slice(0, 5)}-{b.endTime.slice(0, 5)}</div>)}
              {pending.length === 0 && <p className="text-slate-500">No pending bookings.</p>}
            </div>
            <div>
              <h4 className="font-semibold mb-2">Approved</h4>
              {approved.map((b) => <div key={b.id} className="border rounded-lg px-3 py-2 mb-1">{b.facilityName} {new Date(b.date).toLocaleDateString()} {b.startTime.slice(0, 5)}-{b.endTime.slice(0, 5)}</div>)}
              {approved.length === 0 && <p className="text-slate-500">No approved bookings.</p>}
            </div>
            <div>
              <h4 className="font-semibold mb-2">Rejected</h4>
              {rejected.map((b) => <div key={b.id} className="border rounded-lg px-3 py-2 mb-1">{b.facilityName} {b.rejectionReason ? `- ${b.rejectionReason}` : ''}</div>)}
              {rejected.length === 0 && <p className="text-slate-500">No rejected bookings.</p>}
            </div>
          </div>
        </section>
      )}

      {!isNormalStudent && (
      <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-6 items-start">
        <aside className="lg:sticky lg:top-24 space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Member Overview</p>
            <div className="mt-3 space-y-2 text-sm font-semibold">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-slate-500 inline-flex items-center gap-1.5"><Users2 size={14} /> Team Size</span>
                <span className="text-slate-900">{members.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-slate-500 inline-flex items-center gap-1.5"><Trophy size={14} /> My Points</span>
                <span className="text-orange-600">{myPoints}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-slate-500 inline-flex items-center gap-1.5"><Medal size={14} /> My Rank</span>
                <span className="text-slate-900">{myRank ? `#${myRank}` : '-'}</span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">Workspace Sections</p>
            <div className="space-y-2">
              {memberNavItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all ${
                      active
                        ? 'border-orange-500 bg-orange-500 text-white shadow-lg shadow-orange-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50/30'
                    }`}
                  >
                    <p className={`text-[11px] font-black uppercase tracking-[0.14em] ${active ? 'text-white' : 'text-slate-800'}`}>{item.label}</p>
                    <p className={`text-[11px] mt-1 ${active ? 'text-orange-100' : 'text-slate-500'}`}>{item.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">Live Signals</p>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 border border-emerald-100">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold"><CalendarCheck2 size={13} /> Approved Matches</span>
                <span className="font-black text-emerald-700">{approvedOrScheduledMatches.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 border border-amber-100">
                <span className="inline-flex items-center gap-1.5 text-amber-700 font-bold"><BellRing size={13} /> Announcements</span>
                <span className="font-black text-amber-700">{announcements.length}</span>
              </div>
            </div>
          </div>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="rounded-3xl bg-gradient-to-r from-orange-500 via-orange-500 to-amber-500 px-6 py-5 text-white shadow-xl shadow-orange-200">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-orange-100">Member Workspace</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight">{activeTabCopy[activeTab].heading}</h2>
            <p className="mt-1 text-sm text-orange-100">{activeTabCopy[activeTab].summary}</p>
          </div>

          {activeTab === 'members' && (
            <section>
              {teamId && userId ? (
                <TeamDetails
                  members={members}
                  teamId={teamId}
                  actorUserId={userId}
                  actorRole={user?.teamRole}
                />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-4 text-sm text-slate-500">Team details unavailable.</div>
              )}
            </section>
          )}

          {activeTab === 'leaderboard' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/40 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">Leaderboard</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Overall member ranking by performance points</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">My Standing</p>
                  <p className="text-sm font-bold text-orange-600">{myRank ? `#${myRank}` : '-'} • {myPoints} pts</p>
                </div>
              </div>

              <div className="p-4 space-y-2">
                {leaderboard.map((item) => {
                  const isMe = item.userId === userId;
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
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${
                        isMe ? 'border-orange-300 bg-orange-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`inline-flex items-center justify-center h-7 min-w-7 px-2 rounded-lg text-xs font-black border ${rankTone}`}>
                          #{item.rank}
                        </span>
                        <span className={`truncate ${isMe ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                          {item.name}
                          {isMe ? ' (You)' : ''}
                        </span>
                      </div>
                      <span className="font-black text-slate-900">{item.points} pts</span>
                    </div>
                  );
                })}
                {leaderboard.length === 0 && <p className="text-sm text-slate-500">No points data yet.</p>}
              </div>
            </section>
          )}

          {activeTab === 'announcements' && (
            <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">Team Broadcast</h3>
                  <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Official Updates & Alerts</p>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-400">
                  {announcements.length} LOGGED
                </div>
              </div>

              <div className="max-h-[520px] overflow-y-auto p-6 bg-slate-50/30">
                <div className="space-y-6">
                  {announcements.length > 0 ? (
                    announcements.map((a, idx) => (
                      <div key={a.id} className="relative pl-8">
                        {idx !== announcements.length - 1 && (
                          <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100" />
                        )}

                        <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center z-10">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        </div>

                        <article className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:border-orange-200 transition-colors">
                          <div className="flex items-center justify-between mb-2">
                            <div className="text-[11px] font-bold text-slate-900 uppercase tracking-tight">
                              {a.createdByName || 'Team Management'}
                              {a.createdByRole ? ` (${a.createdByRole})` : ''}
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium">
                              {new Date(a.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                            </div>
                          </div>
                          <p className="text-sm text-slate-700 leading-relaxed">{a.message}</p>
                        </article>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Active Broadcasts</p>
                      <p className="text-xs text-slate-400 mt-1 font-medium">Updates will appear here as they are posted.</p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'matches' && (
            <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">Approved Match Details</h3>
                  <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Scheduled & Confirmed Match Timeline</p>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-400">
                  {approvedOrScheduledMatches.length} MATCHES
                </div>
              </div>

              <div className="max-h-[520px] overflow-y-auto p-6 bg-slate-50/30">
                <div className="space-y-6">
                  {approvedOrScheduledMatches.length > 0 ? (
                    approvedOrScheduledMatches.map((m, idx) => (
                      <div key={m.id} className="relative pl-8">
                        {idx !== approvedOrScheduledMatches.length - 1 && (
                          <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100" />
                        )}

                        <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center z-10">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        </div>

                        <article className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:border-orange-200 transition-colors">
                          <div className="flex items-center justify-between mb-2 gap-3">
                            <div className="text-[11px] font-bold text-slate-900 uppercase tracking-tight">{m.matchTitle}</div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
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
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Approved Matches</p>
                      <p className="text-xs text-slate-400 mt-1 font-medium">Match details will appear here after captain booking approval.</p>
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
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">Approved Facility Booking Details</h3>
                  <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Confirmed Venue Allocation Timeline</p>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-400">
                  {approvedTeamBookings.length} BOOKINGS
                </div>
              </div>

              {nextApprovedBooking && (
                <div className="mx-6 mt-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.16em] text-orange-700">Next Booking Reminder</p>
                    <p className="mt-1 text-sm font-bold text-slate-900">{nextApprovedBooking.matchTitle} at {nextApprovedBooking.facilityName}</p>
                    <p className="text-xs text-slate-600 mt-1">
                      {new Date(nextApprovedBooking.date).toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} • {nextApprovedBooking.startTime.slice(0, 5)}-{nextApprovedBooking.endTime.slice(0, 5)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-orange-300 bg-white px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-orange-700">
                    Upcoming
                  </span>
                </div>
              )}

              <div className="max-h-[520px] overflow-y-auto p-6 bg-slate-50/30">
                <div className="space-y-6">
                  {approvedTeamBookings.length > 0 ? (
                    approvedTeamBookings.map((b, idx) => (
                      <div key={b.id} className="relative pl-8">
                        {idx !== approvedTeamBookings.length - 1 && (
                          <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100" />
                        )}

                        <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center z-10">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        </div>

                        <article className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:border-orange-200 transition-colors">
                          <div className="flex items-start gap-3">
                            <div className="shrink-0 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-2 min-w-[86px] text-center">
                              <p className="text-[9px] font-black uppercase tracking-[0.12em] text-orange-700">Date</p>
                              <p className="mt-1 text-xs font-black text-slate-900">
                                {new Date(b.date).toLocaleDateString([], { day: '2-digit', month: 'short' })}
                              </p>
                              <p className="text-[10px] text-slate-500">{new Date(b.date).toLocaleDateString([], { weekday: 'short' })}</p>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between mb-2 gap-3">
                                <div className="text-[11px] font-bold text-slate-900 uppercase tracking-tight truncate">{b.facilityName}</div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
                                  Approved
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
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Approved Bookings</p>
                      <p className="text-xs text-slate-400 mt-1 font-medium">Facility approvals will appear here after captain requests are approved.</p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'profile' && (
            <section>
              <ProfileManager />
            </section>
          )}
        </section>
      </div>
      )}
    </TeamModuleShell>
  );
}
