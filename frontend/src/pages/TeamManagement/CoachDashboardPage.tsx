import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import TeamModuleShell from './TeamModuleShell';
import { useAuth } from '../../context/AuthContext';
import { teamManagementService } from '../../services/teamManagementService';
import type { JoinRequest, LeaderboardItem, TeamBooking, TeamMatch, TeamMember, TeamNotification } from '../../types/teamManagement';
import TeamDetails from './components/TeamDetails';

const statusClass: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-700',
  Approved: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
};

export default function CoachDashboardPage() {
  const { user } = useAuth();
  if (user?.teamRole !== 'President' && user?.teamRole !== 'Coach') {
    return <Navigate to="/dashboard" replace />;
  }

  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [pendingBookings, setPendingBookings] = useState<TeamBooking[]>([]);
  const [matches, setMatches] = useState<TeamMatch[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [notifications, setNotifications] = useState<TeamNotification[]>([]);
  const [rejectReasons, setRejectReasons] = useState<Record<number, string>>({});

  const teamId = user?.teamId;
  const userId = user?.id;

  const load = async () => {
    if (!teamId || !userId) return;
    const [r, membersList, pendingList, matchList, leaderboardList, notificationsList] = await Promise.all([
      teamManagementService.getTeamJoinRequests(teamId, userId),
      teamManagementService.getMembers(teamId, userId),
      teamManagementService.getPendingBookingApprovals(teamId, userId),
      teamManagementService.getMatches(teamId, userId),
      teamManagementService.getLeaderboard(teamId, userId),
      teamManagementService.getNotifications(userId),
    ]);
    setRequests(r);
    setMembers(membersList);
    setPendingBookings(pendingList);
    setMatches(matchList);
    setLeaderboard(leaderboardList);
    setNotifications(notificationsList);
  };

  useEffect(() => {
    load();
  }, [teamId, userId]);

  const canApprove = user?.teamRole === 'President';

  return (
    <TeamModuleShell title="President Dashboard" subtitle="Approve captain facility requests and monitor team operations">
      <div className="grid lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800 mb-3">Join Requests</h2>
          <div className="space-y-2">
            {requests.map((r) => (
              <div key={r.id} className="border rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-sm text-slate-500">{r.phone} - {r.sportType}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${statusClass[r.status] || 'bg-slate-100 text-slate-700'}`}>{r.status}</span>
                </div>
                {r.message && <p className="text-sm mt-2">{r.message}</p>}
                {r.status === 'Pending' && (
                  <div className="mt-2 flex gap-2">
                    <button className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-sm" onClick={async () => { if (!userId) return; await teamManagementService.approveJoinRequest(r.id, userId); await load(); }}>Approve</button>
                    <button className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm" onClick={async () => { if (!userId) return; await teamManagementService.rejectJoinRequest(r.id, userId); await load(); }}>Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800 mb-3">Notifications</h2>
          <div className="space-y-2 text-sm">
            {notifications.map((n) => (
              <div key={n.id} className="border rounded-lg px-3 py-2">{n.message}</div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-4 bg-white rounded-xl border border-slate-200 p-4">
        <h2 className="font-semibold text-slate-800 mb-3">Pending Facility Booking Approvals</h2>
        {!canApprove && <p className="text-sm text-amber-700 mb-3">Only President can approve or reject captain booking requests.</p>}
        <div className="space-y-2 text-sm">
          {pendingBookings.map((b) => (
            <div key={b.id} className="border rounded-lg px-3 py-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span>{b.facilityName} - {b.matchTitle} ({new Date(b.date).toLocaleDateString()} {b.startTime.slice(0, 5)}-{b.endTime.slice(0, 5)})</span>
                <span className="text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-700">{b.status}</span>
              </div>
              <textarea
                className="mt-2 w-full border rounded-lg px-3 py-2 text-sm"
                rows={2}
                placeholder="Optional rejection reason"
                value={rejectReasons[b.id] || ''}
                onChange={(e) => setRejectReasons((prev) => ({ ...prev, [b.id]: e.target.value }))}
              />
              <div className="mt-2 flex gap-2">
                <button
                  disabled={!canApprove}
                  className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-sm"
                  onClick={async () => {
                    if (!userId || !canApprove) return;
                    await teamManagementService.approveOrRejectBooking({ actorUserId: userId, bookingId: b.id, decision: 'Approved' });
                    await load();
                  }}
                >
                  Approve
                </button>
                <button
                  disabled={!canApprove}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm"
                  onClick={async () => {
                    if (!userId || !canApprove) return;
                    await teamManagementService.approveOrRejectBooking({ actorUserId: userId, bookingId: b.id, decision: 'Rejected', rejectionReason: (rejectReasons[b.id] || '').trim() || undefined });
                    await load();
                  }}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
          {pendingBookings.length === 0 && <p className="text-slate-500">No pending facility booking requests.</p>}
        </div>
      </section>

      {teamId && userId && (
        <section className="mt-4">
          <TeamDetails
            members={members}
            teamId={teamId}
            actorUserId={userId}
            actorRole={user?.teamRole}
            onPointsUpdated={load}
          />
        </section>
      )}

      <div className="grid lg:grid-cols-2 gap-4 mt-4">
        <section className="bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800 mb-3">Match Schedule</h2>
          <div className="space-y-2 text-sm">
            {matches.map((m) => (
              <div key={m.id} className="border rounded-lg px-3 py-2 flex justify-between">
                <span>{m.matchTitle} vs {m.opponent} - {new Date(m.matchDate).toLocaleString()}</span>
                <span className="text-slate-500">{m.status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800 mb-3">Player Performance</h2>
          <div className="space-y-2 text-sm">
            {leaderboard.map((item) => (
              <div key={item.userId} className="border rounded-lg px-3 py-2 flex justify-between">
                <span>#{item.rank} {item.name}</span>
                <span className="font-semibold">{item.points}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </TeamModuleShell>
  );
}
