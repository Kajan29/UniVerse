import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { resolveCouncilRole } from '../roleAccess';
import sportsCouncilService, { CouncilBookingItem } from '../../../../services/sportsCouncilService';
import { Skeleton } from '../../../../components/ui/skeleton';

const BookingsPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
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

  const totalCount = filteredRows.length;
  const totalBookedHours = filteredRows.reduce((sum, row) => sum + (row.bookedHours || 0), 0);
  const averageBookedHours = totalCount > 0 ? totalBookedHours / totalCount : 0;

  return (
    <CouncilPageShell
      title="Booking Desk"
      description="Booking visibility center with sport/date/requester filters in a clean captain-style layout."
    >
      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h3 className="text-sm font-black tracking-wide text-slate-900">Integration Actions</h3>
            <p className="text-sm text-slate-500 mt-1">Quick links to booking pages. This desk is now view-only.</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Link to="/sports-manage/facilities" className="rounded-xl bg-orange-600 text-white px-4 py-2 text-sm font-bold hover:bg-orange-700">Open Facilities</Link>
            <Link to="/sports-manage/my-bookings" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">Open My Bookings</Link>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-orange-900">
          Active role: <span className="font-bold">{role}</span> - View-only booking list (approve/reject removed).
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          <div className="rounded-xl bg-slate-50 px-4 py-3 border border-slate-200">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Total</p>
            <p className="text-xl font-black text-slate-800 mt-1">{totalCount}</p>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3 border border-slate-200">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Booked Hours</p>
            <p className="text-xl font-black text-emerald-600 mt-1">{totalBookedHours.toFixed(1)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3 border border-slate-200">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Avg Hours / Booking</p>
            <p className="text-xl font-black text-rose-600 mt-1">{averageBookedHours.toFixed(1)}</p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 mt-4">
        <h3 className="text-sm font-black tracking-wide text-slate-900">Booking Requests</h3>
        <p className="text-sm text-slate-500 mt-1">Filter by date, sport, and requester.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="border border-slate-300 rounded-xl px-3 py-2.5" />
          <input type="text" placeholder="Filter by sport" value={sportFilter} onChange={(e) => setSportFilter(e.target.value)} className="border border-slate-300 rounded-xl px-3 py-2.5" />
          <input type="text" placeholder="Filter by user" value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="border border-slate-300 rounded-xl px-3 py-2.5" />
        </div>

        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading && (
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-5 gap-3 pb-2 border-b border-slate-200">
              {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-3 w-16" />)}
            </div>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="grid grid-cols-5 gap-3 py-2.5">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-10" />
              </div>
            ))}
          </div>
        )}

        {!loading && (
          <div className="overflow-x-auto mt-4">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-xs tracking-wider">
                  <th className="py-3 text-left">Date</th>
                  <th className="py-3 text-left">Sport</th>
                  <th className="py-3 text-left">User</th>
                  <th className="py-3 text-left">Venue</th>
                  <th className="py-3 text-left">Booked Hours</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.id} className="border-b border-slate-100 hover:bg-orange-50/30 transition-colors">
                    <td className="py-3 pr-3 font-semibold text-slate-700">{new Date(row.date).toLocaleDateString()}</td>
                    <td className="py-3 pr-3 text-slate-700">{row.sport}</td>
                    <td className="py-3 pr-3 text-slate-700">{row.requester}</td>
                    <td className="py-3 pr-3 text-slate-700">{row.venue}</td>
                    <td className="py-3 text-slate-700 font-semibold">{(row.bookedHours || 0).toFixed(1)}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default BookingsPage;
