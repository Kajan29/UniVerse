import React, { useEffect, useMemo, useState } from 'react';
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
      <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-orange-50/40 to-cyan-50/40 p-5 shadow-sm">
        <div>
          <div>
            <h3 className="text-sm font-black tracking-wide text-slate-900">Integration Actions</h3>
            <p className="text-sm text-slate-500 mt-1">Quick links to booking pages. This desk is now view-only.</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 px-4 py-3 text-sm text-orange-900">
          Active role: <span className="font-bold">{role}</span> - Booking records are visible in this view.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          <div className="rounded-xl bg-gradient-to-br from-violet-50 to-indigo-50 px-4 py-3 border border-indigo-200">
            <p className="text-xs text-indigo-500 font-black uppercase tracking-widest">Total</p>
            <p className="text-xl font-black text-indigo-700 mt-1">{totalCount}</p>
          </div>
          <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 px-4 py-3 border border-emerald-200">
            <p className="text-xs text-emerald-600 font-black uppercase tracking-widest">Booked Hours</p>
            <p className="text-xl font-black text-emerald-700 mt-1">{totalBookedHours.toFixed(1)}</p>
          </div>
          <div className="rounded-xl bg-gradient-to-br from-rose-50 to-orange-50 px-4 py-3 border border-rose-200">
            <p className="text-xs text-rose-500 font-black uppercase tracking-widest">Avg Hours / Booking</p>
            <p className="text-xl font-black text-rose-700 mt-1">{averageBookedHours.toFixed(1)}</p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 mt-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-base font-black tracking-wide text-slate-900">Booking Requests</h3>
            <p className="text-sm text-slate-500 mt-1">Filter by date, sport, and requester.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-600">
              {filteredRows.length} visible records
            </div>
            <button
              type="button"
              onClick={() => {
                setDateFilter('');
                setSportFilter('');
                setUserFilter('');
              }}
              className="rounded-full border border-slate-300 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-orange-300"
            >
              Clear Filters
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50/40 p-3">
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="border border-slate-300 bg-white rounded-xl px-3 py-2.5 shadow-sm focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-400" />
          <input type="text" placeholder="Filter by sport" value={sportFilter} onChange={(e) => setSportFilter(e.target.value)} className="border border-slate-300 bg-white rounded-xl px-3 py-2.5 shadow-sm focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-400" />
          <input type="text" placeholder="Filter by user" value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="border border-slate-300 bg-white rounded-xl px-3 py-2.5 shadow-sm focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-400" />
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
          <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200 shadow-sm">
            <table className="min-w-full text-sm bg-white">
              <thead>
                <tr className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50 text-slate-500 uppercase text-xs tracking-wider">
                  <th className="py-3 px-4 text-left">Date</th>
                  <th className="py-3 px-4 text-left">Sport</th>
                  <th className="py-3 px-4 text-left">User</th>
                  <th className="py-3 px-4 text-left">Venue</th>
                  <th className="py-3 px-4 text-left">Booked Hours</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center">
                      <p className="text-sm font-bold text-slate-500">No bookings found for the current filters</p>
                      <p className="mt-1 text-xs text-slate-400">Try changing date, sport, or user filters.</p>
                    </td>
                  </tr>
                )}
                {filteredRows.map((row) => (
                  <tr key={row.id} className="border-b border-slate-100 hover:bg-gradient-to-r hover:from-orange-50/50 hover:to-cyan-50/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-700">{new Date(row.date).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-slate-700">
                      <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-black text-indigo-700">
                        {row.sport}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{row.requester}</td>
                    <td className="py-3 px-4 text-slate-700">{row.venue}</td>
                    <td className="py-3 px-4 text-slate-700 font-semibold">
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700">
                        {(row.bookedHours || 0).toFixed(1)}h
                      </span>
                    </td>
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
