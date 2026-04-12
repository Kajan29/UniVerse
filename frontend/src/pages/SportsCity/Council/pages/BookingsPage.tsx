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
      title=""
      description=""
    >
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-sm">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">Sports Council</p>
            <p className="text-xs text-slate-400 font-medium leading-tight">University Portal</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-blue-500" />
          <span className="text-xs font-semibold text-blue-700 capitalize">{role}</span>
        </div>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Booking Desk</h1>
        <p className="mt-1 text-sm text-slate-500">Booking visibility center with sport/date/requester filters.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-xl font-bold text-slate-900">Integration Actions</h3>
        <p className="mt-1 text-sm text-slate-500">Quick links to booking pages. This desk is now view-only.</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span> - Booking records are visible in this view.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{totalCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Booked Hours</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{totalBookedHours.toFixed(1)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Avg Hours / Booking</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{averageBookedHours.toFixed(1)}</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 mt-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-base font-bold tracking-wide text-slate-900">Booking Requests</h3>
            <p className="text-sm text-slate-500 mt-1">Filter by date, sport, and requester.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {filteredRows.length} visible records
            </div>
            <button
              type="button"
              onClick={() => {
                setDateFilter('');
                setSportFilter('');
                setUserFilter('');
              }}
              className="rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 rounded-xl border border-slate-200 bg-white p-3">
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="border border-slate-300 bg-slate-50 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 focus:bg-white" />
          <input type="text" placeholder="Filter by sport" value={sportFilter} onChange={(e) => setSportFilter(e.target.value)} className="border border-slate-300 bg-slate-50 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 focus:bg-white" />
          <input type="text" placeholder="Filter by user" value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="border border-slate-300 bg-slate-50 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 focus:bg-white" />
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
          <div className="overflow-x-auto mt-4 rounded-xl border border-slate-200">
            <table className="min-w-full text-sm bg-white">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-xs tracking-wide">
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
                  <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-700">{new Date(row.date).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-slate-700">
                      <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {row.sport}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{row.requester}</td>
                    <td className="py-3 px-4 text-slate-700">{row.venue}</td>
                    <td className="py-3 px-4 text-slate-700 font-semibold">
                      <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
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
