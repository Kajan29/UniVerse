import { useMemo, useState } from 'react';
import type { FacilityOption, TeamBooking, TeamMatch } from '../../../types/teamManagement';
import { teamManagementService } from '../../../services/teamManagementService';
import PanelCard from './ui/PanelCard';
import PrimaryButton from './ui/PrimaryButton';

interface Props {
  teamId: number;
  userId: number;
  sportType: string;
  matches: TeamMatch[];
  facilities: FacilityOption[];
  bookings: TeamBooking[];
  selectedMatchId?: number;
  onBooked: () => void;
}

export default function FacilityBooking({ teamId, userId, sportType, matches, facilities, bookings, selectedMatchId, onBooked }: Props) {
  const pendingMatches = useMemo(() => matches.filter((m) => m.status === 'Pending Booking' && m.createdByUserId === userId), [matches, userId]);
  const pendingBookings = useMemo(() => bookings.filter((b) => b.status === 'Pending'), [bookings]);
  const approvedBookings = useMemo(() => bookings.filter((b) => b.status === 'Approved'), [bookings]);
  const rejectedBookings = useMemo(() => bookings.filter((b) => b.status === 'Rejected'), [bookings]);

  const [payload, setPayload] = useState({
    matchId: selectedMatchId || 0,
    facilityId: 0,
    date: '',
    startTime: '10:00:00',
    endTime: '11:00:00',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  return (
    <PanelCard title="Facility Booking" subtitle="Request booking now, then wait for approval">
      <div className="grid md:grid-cols-5 gap-2">
        <input className="border rounded-lg px-3 py-2 bg-slate-50" value={sportType} disabled />
        <select className="border rounded-lg px-3 py-2" value={payload.matchId} onChange={(e) => setPayload({ ...payload, matchId: Number(e.target.value) })}>
          <option value={0}>Select Match</option>
          {pendingMatches.map((m) => (
            <option key={m.id} value={m.id}>{m.matchTitle} - {new Date(m.matchDate).toLocaleDateString()}</option>
          ))}
        </select>

        <select className="border rounded-lg px-3 py-2" value={payload.facilityId} onChange={(e) => setPayload({ ...payload, facilityId: Number(e.target.value) })}>
          <option value={0}>Select Facility</option>
          {facilities.map((f) => (
            <option key={f.id} value={f.id}>{f.name} ({f.sportType})</option>
          ))}
        </select>

        <input className="border rounded-lg px-3 py-2" type="date" value={payload.date} onChange={(e) => setPayload({ ...payload, date: e.target.value })} />
        <input className="border rounded-lg px-3 py-2" type="time" value={payload.startTime.slice(0, 5)} onChange={(e) => setPayload({ ...payload, startTime: `${e.target.value}:00` })} />
        <input className="border rounded-lg px-3 py-2" type="time" value={payload.endTime.slice(0, 5)} onChange={(e) => setPayload({ ...payload, endTime: `${e.target.value}:00` })} />
      </div>

      <div className="mt-3 flex justify-end">
        <PrimaryButton
          onClick={async () => {
            if (!payload.matchId || !payload.facilityId || !payload.date) {
              setError('Please select match, facility, and date.');
              return;
            }
            setError('');
            setSuccess('');
            try {
              await teamManagementService.createBookingRequest({
                actorUserId: userId,
                teamId,
                matchId: payload.matchId,
                facilityId: payload.facilityId,
                date: payload.date,
                startTime: payload.startTime,
                endTime: payload.endTime,
              });
              setSuccess('Booking requested. Awaiting approval.');
              onBooked();
            } catch (err: any) {
              setError(err?.response?.data?.message || 'Booking failed.');
            }
          }}
        >
          Request Booking
        </PrimaryButton>
      </div>

      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      {success && <p className="mt-2 text-sm text-emerald-700">{success}</p>}

      <div className="mt-4 grid sm:grid-cols-2 gap-2 text-sm">
        {facilities.map((f) => (
          <div key={f.id} className="border rounded-lg p-2 text-slate-700">
            <p className="font-semibold">{f.name}</p>
            <p className="text-xs text-slate-500">{f.location}</p>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <h3 className="font-semibold text-slate-800 mb-2">Pending Bookings</h3>
        <div className="space-y-2">
          {pendingBookings.slice(0, 8).map((b) => (
            <div key={b.id} className="border rounded-lg px-3 py-2 text-sm flex justify-between">
              <span>{b.facilityName} - {b.matchTitle} ({new Date(b.date).toLocaleDateString()} {b.startTime.slice(0, 5)}-{b.endTime.slice(0, 5)})</span>
              <span className="font-medium">{b.status}</span>
            </div>
          ))}
          {pendingBookings.length === 0 && <p className="text-sm text-slate-500">No pending booking requests.</p>}
        </div>
      </div>

      <div className="mt-4">
        <h3 className="font-semibold text-slate-800 mb-2">Approved Bookings</h3>
        <div className="space-y-2">
          {approvedBookings.slice(0, 8).map((b) => (
            <div key={b.id} className="border rounded-lg px-3 py-2 text-sm flex justify-between">
              <span>{b.facilityName} - {b.matchTitle} ({new Date(b.date).toLocaleDateString()} {b.startTime.slice(0, 5)}-{b.endTime.slice(0, 5)})</span>
              <span className="font-medium">{b.status}</span>
            </div>
          ))}
          {approvedBookings.length === 0 && <p className="text-sm text-slate-500">No approved facility bookings yet.</p>}
        </div>
      </div>

      <div className="mt-4">
        <h3 className="font-semibold text-slate-800 mb-2">Rejected Bookings</h3>
        <div className="space-y-2">
          {rejectedBookings.slice(0, 8).map((b) => (
            <div key={b.id} className="border rounded-lg px-3 py-2 text-sm">
              <div className="flex justify-between gap-2">
                <span>{b.facilityName} - {b.matchTitle} ({new Date(b.date).toLocaleDateString()} {b.startTime.slice(0, 5)}-{b.endTime.slice(0, 5)})</span>
                <span className="font-medium">{b.status}</span>
              </div>
              {b.rejectionReason && <p className="text-xs text-rose-700 mt-1">Reason: {b.rejectionReason}</p>}
            </div>
          ))}
          {rejectedBookings.length === 0 && <p className="text-sm text-slate-500">No rejected booking requests.</p>}
        </div>
      </div>
    </PanelCard>
  );
}
