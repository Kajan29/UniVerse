import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { teamManagementService } from '../../services/teamManagementService';
import type { FacilityAvailability, FacilityOption, LeaderboardItem, TeamAnnouncement, TeamBooking, TeamMember } from '../../types/teamManagement';
import TeamModuleShell from './TeamModuleShell';

export default function MemberDashboardPage() {
  const { user } = useAuth();
  if (user?.teamRole !== 'Member' && user?.teamRole !== 'NormalStudent') {
    return <Navigate to="/dashboard" replace />;
  }

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [announcements, setAnnouncements] = useState<TeamAnnouncement[]>([]);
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
        const [m, l, a] = await Promise.all([
          teamManagementService.getMembers(teamId, userId),
          teamManagementService.getLeaderboard(teamId, userId),
          teamManagementService.getAnnouncements(teamId, userId),
        ]);
        setMembers(m);
        setLeaderboard(l);
        setAnnouncements(a);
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

  return (
    <TeamModuleShell title={isNormalStudent ? 'Normal Student Dashboard' : 'Member Dashboard'} subtitle={isNormalStudent ? 'Book facilities with captain-priority slot visibility' : 'View team details, points, ranking, and announcements'}>
      {isNormalStudent && (
        <section className="mb-4 bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800 mb-3">Facility Booking</h2>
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
      <div className="grid lg:grid-cols-3 gap-4">
        <section className="bg-white rounded-xl border border-slate-200 p-4 lg:col-span-2">
          <h2 className="font-semibold text-slate-800 mb-3">Team Members</h2>
          <div className="space-y-2">
            {members.map((m) => (
              <div key={m.userId} className="flex justify-between border rounded-lg px-3 py-2 text-sm">
                <span>{m.name} {m.phone ? `(${m.phone})` : ''}</span>
                <span className="text-slate-500">{m.role}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800 mb-3">Leaderboard</h2>
          <div className="space-y-2 text-sm">
            {leaderboard.map((item) => (
              <div key={item.userId} className="flex justify-between border rounded-lg px-3 py-2">
                <span>#{item.rank} {item.name}</span>
                <span className="font-semibold">{item.points}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      )}

      {!isNormalStudent && (
        <section className="mt-4 bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800 mb-3">Announcements</h2>
          <div className="space-y-2 text-sm">
            {announcements.map((a) => (
              <div key={a.id} className="border rounded-lg px-3 py-2">{a.message}</div>
            ))}
          </div>
        </section>
      )}
    </TeamModuleShell>
  );
}
