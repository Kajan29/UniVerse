import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { CouncilBookingItem } from '../../../../services/sportsCouncilService';

const statusClass: Record<string, string> = {
  Pending: 'council-badge council-badge-pending',
  Approved: 'council-badge council-badge-done',
  Confirmed: 'council-badge council-badge-done',
  Rejected: 'council-badge council-badge-danger',
  Cancelled: 'council-badge council-badge-danger',
};

const BookingsPage: React.FC = () => {
  const [rows, setRows] = useState<CouncilBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');

  const loadBookings = async () => {
    try {
      setLoading(true);
      const response = await sportsCouncilService.getBookings();
      setRows(response);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesDate = !dateFilter || row.date.slice(0, 10) === dateFilter;
      const matchesSport = !sportFilter || row.sport.toLowerCase().includes(sportFilter.toLowerCase());
      const matchesUser = !userFilter || row.requester.toLowerCase().includes(userFilter.toLowerCase());
      return matchesDate && matchesSport && matchesUser;
    });
  }, [rows, dateFilter, sportFilter, userFilter]);

  const onReview = async (bookingId: number, approve: boolean) => {
    try {
      await sportsCouncilService.reviewBooking(bookingId, approve, approve ? 'Approved by council' : 'Rejected by council');
      await loadBookings();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update booking status.');
    }
  };

  return (
    <CouncilPageShell
      title="Booking Management"
      description="Review requests, approve or reject bookings, and sync operations with the existing booking system."
    >
      <section className="council-card">
        <h3>Integration Actions</h3>
        <p>Use existing booking pages for live operations while this dashboard gives role-based control and visibility.</p>
        <div className="flex gap-3 mt-4 flex-wrap">
          <Link to="/sports-manage/facilities" className="rounded-xl bg-blue-700 text-white px-4 py-2 text-sm font-bold">Open Facilities</Link>
          <Link to="/sports-manage/my-bookings" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700">Open My Bookings</Link>
        </div>
      </section>

      <section className="council-card mt-4">
        <h3>Booking Requests</h3>
        <p>Filter by date, sport, and requester before approval decisions.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2" />
          <input type="text" placeholder="Filter by sport" value={sportFilter} onChange={(e) => setSportFilter(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2" />
          <input type="text" placeholder="Filter by user" value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2" />
        </div>

        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading && <div className="mt-3">Loading bookings...</div>}

        {!loading && (
          <table className="council-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Sport</th>
                <th>User</th>
                <th>Venue</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={row.id}>
                  <td>{new Date(row.date).toLocaleDateString()}</td>
                  <td>{row.sport}</td>
                  <td>{row.requester}</td>
                  <td>{row.venue}</td>
                  <td><span className={statusClass[row.status] || 'council-badge'}>{row.status}</span></td>
                  <td>
                    {row.status === 'Pending' ? (
                      <div className="flex gap-2">
                        <button onClick={() => onReview(row.id, true)} className="px-2 py-1 text-xs bg-emerald-600 text-white rounded">Approve</button>
                        <button onClick={() => onReview(row.id, false)} className="px-2 py-1 text-xs bg-rose-600 text-white rounded">Reject</button>
                      </div>
                    ) : (
                      <span className="text-slate-400 text-xs">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default BookingsPage;
