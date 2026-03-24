import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { CouncilBookingItem } from '../../../../services/sportsCouncilService';

const getStatusStyles = (status: string) => {
  switch (status) {
    case 'Pending':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Approved':
    case 'Confirmed':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'Rejected':
    case 'Cancelled':
      return 'border-rose-200 bg-rose-50 text-rose-800';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-700';
  }
};

const AVATAR_PALETTES = [
  'bg-blue-600',
  'bg-violet-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-cyan-600',
  'bg-pink-600',
  'bg-indigo-600',
];

const getAvatarColour = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) & 0xffff;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));

const getInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'NA';

const BookingsPage: React.FC = () => {
  const [rows, setRows] = useState<CouncilBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadBookings = async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;

    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await sportsCouncilService.getBookings();
      setRows(response);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load bookings.');
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesDate = !dateFilter || row.date.slice(0, 10) === dateFilter;
      const matchesSport = !sportFilter || row.sport.toLowerCase().includes(sportFilter.toLowerCase());
      const matchesUser = !userFilter || row.requester.toLowerCase().includes(userFilter.toLowerCase());
      const matchesStatus = !statusFilter || row.status === statusFilter;
      return matchesDate && matchesSport && matchesUser && matchesStatus;
    });
  }, [rows, dateFilter, sportFilter, userFilter, statusFilter]);

  const onReview = async (bookingId: number, approve: boolean) => {
    try {
      setReviewingId(bookingId);
      setError(null);
      await sportsCouncilService.reviewBooking(
        bookingId,
        approve,
        approve ? 'Approved by council' : 'Rejected by council',
      );
      await loadBookings({ silent: true });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update booking status.');
    } finally {
      setReviewingId(null);
    }
  };

  const clearFilters = () => {
    setDateFilter('');
    setSportFilter('');
    setUserFilter('');
    setStatusFilter('');
  };

  const pendingCount = filteredRows.filter((row) => row.status === 'Pending').length;
  const approvedCount = filteredRows.filter((row) => row.status === 'Approved' || row.status === 'Confirmed').length;
  const rejectedCount = filteredRows.filter((row) => row.status === 'Rejected' || row.status === 'Cancelled').length;
  const activeFilterCount = [dateFilter, sportFilter.trim(), userFilter.trim(), statusFilter].filter(Boolean).length;
  const hasFilters = activeFilterCount > 0;
  const resultsLabel = hasFilters
    ? `${filteredRows.length} of ${rows.length} bookings match your filters`
    : `${rows.length} bookings ready for review`;

  const renderReviewActions = (row: CouncilBookingItem, compact = false) => {
    if (row.status !== 'Pending') {
      return <span className="text-sm text-slate-400">No action needed</span>;
    }

    const isReviewing = reviewingId === row.id;
    const sharedClassName = compact
      ? 'inline-flex min-w-[108px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60'
      : 'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60';

    return (
      <div className={`flex ${compact ? 'flex-1' : 'flex-wrap'} gap-2`}>
        <button
          type="button"
          onClick={() => onReview(row.id, true)}
          disabled={isReviewing}
          className={`${sharedClassName} border border-emerald-200 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700`}
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          {isReviewing ? 'Saving...' : 'Approve'}
        </button>
        <button
          type="button"
          onClick={() => onReview(row.id, false)}
          disabled={isReviewing}
          className={`${sharedClassName} border border-rose-200 bg-white text-rose-700 shadow-sm hover:bg-rose-50`}
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Reject
        </button>
      </div>
    );
  };

  return (
    <CouncilPageShell
      title="Booking Management"
      description="Review requests, approve or reject bookings, and keep facility operations moving without friction."
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className="rounded-[24px] border border-slate-200 bg-white px-6 py-7 shadow-sm sm:px-8">
          <div className="flex h-full flex-col justify-between gap-8">
            <div className="space-y-4">
              <span className="inline-flex w-fit items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
                Booking Review
              </span>
              <div className="max-w-2xl space-y-3">
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  A professional booking experience built for every student.
                </h2>
                <p className="max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                  Every student's request is shown here in full detail. Filter by status, sport, date, or name to find exactly what you need and act on it quickly.
                </p>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Visible bookings</p>
                  <p className="mt-2 text-3xl font-semibold text-slate-900">{filteredRows.length}</p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Pending review</p>
                  <p className="mt-2 text-3xl font-semibold text-amber-900">{pendingCount}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Active filters</p>
                  <p className="mt-2 text-3xl font-semibold text-slate-900">{activeFilterCount}</p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/sports-manage/facilities"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" />
                  </svg>
                  Facilities
                </Link>
                <Link
                  to="/sports-manage/my-bookings"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
                  </svg>
                  My Bookings
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <article className="rounded-[20px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Total scope</p>
                <h3 className="mt-3 text-3xl font-semibold text-slate-900">{filteredRows.length}</h3>
                <p className="mt-2 text-sm text-slate-500">Bookings visible in the current workspace.</p>
              </div>
              <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
                </svg>
              </div>
            </div>
          </article>

          <article className="rounded-[20px] border border-amber-100 bg-amber-50 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-700">Needs attention</p>
                <h3 className="mt-3 text-3xl font-semibold text-amber-900">{pendingCount}</h3>
                <p className="mt-2 text-sm text-amber-800">Requests waiting for council approval.</p>
              </div>
              <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </article>

          <article className="rounded-[20px] border border-emerald-100 bg-emerald-50 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-700">Approved flow</p>
                <h3 className="mt-3 text-3xl font-semibold text-emerald-900">{approvedCount}</h3>
                <p className="mt-2 text-sm text-emerald-800">Approved or confirmed reservations.</p>
              </div>
              <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </article>

          <article className="rounded-[20px] border border-rose-100 bg-rose-50 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-rose-700">Closed requests</p>
                <h3 className="mt-3 text-3xl font-semibold text-rose-900">{rejectedCount}</h3>
                <p className="mt-2 text-sm text-rose-800">Rejected or cancelled bookings.</p>
              </div>
              <div className="rounded-2xl bg-rose-100 p-3 text-rose-700">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </article>
        </section>
      </div>

      <section className="mt-6 overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-5 sm:px-8">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-semibold text-slate-900">Booking Requests</h2>
                <span className="inline-flex items-center rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                  {filteredRows.length} visible
                </span>
                {hasFilters && (
                  <span className="inline-flex items-center rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                    {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} applied
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600">{resultsLabel}</p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  void loadBookings({ silent: true });
                }}
                disabled={refreshing || loading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg
                  className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582M20 20v-5h-.581M5.41 9A7.972 7.972 0 014 12m15 3a8 8 0 01-13.66 2M18.59 15A7.972 7.972 0 0020 12m-1.34-5A8 8 0 006.34 7" />
                </svg>
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
            <label className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Date</span>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 focus-within:border-slate-400 focus-within:ring-4 focus-within:ring-slate-100">
                <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none"
                />
              </div>
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Sport</span>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 focus-within:border-slate-400 focus-within:ring-4 focus-within:ring-slate-100">
                <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by sport"
                  value={sportFilter}
                  onChange={(event) => setSportFilter(event.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Requester</span>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 focus-within:border-slate-400 focus-within:ring-4 focus-within:ring-slate-100">
                <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A10.972 10.972 0 0112 15c2.52 0 4.841.85 6.879 2.279M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by student"
                  value={userFilter}
                  onChange={(event) => setUserFilter(event.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Status</span>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 focus-within:border-slate-400 focus-within:ring-4 focus-within:ring-slate-100">
                <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
                </svg>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none"
                >
                  <option value="">All statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </label>

            <div className="flex items-end">
              <div className="w-full rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <span className="block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Live summary</span>
                <span className="mt-2 block font-medium">{resultsLabel}</span>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-rose-900">
              <svg className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="h-12 w-12 rounded-full border-4 border-sky-600 border-t-transparent animate-spin" />
              <p className="mt-4 text-sm font-medium text-slate-600">Loading booking queue...</p>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="mt-6 rounded-[20px] border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm">
                <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">No bookings found</h3>
              <p className="mt-2 text-sm text-slate-500">
                {hasFilters
                  ? 'Try clearing a filter or broadening the search terms to see more requests.'
                  : 'No student booking requests have been submitted yet.'}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-4 lg:hidden">
                {filteredRows.map((row) => (
                  <article key={row.id} className="rounded-[20px] border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyles(row.status)}`}>
                            {row.status}
                          </span>
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                            {formatDate(row.date)}
                          </span>
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900">{row.sport}</h3>
                          <p className="mt-1 text-sm text-slate-500">{row.venue}</p>
                        </div>
                      </div>
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-semibold text-white shadow-sm ${getAvatarColour(row.requester)}`}>
                        {getInitials(row.requester)}
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Student</p>
                        <p className="mt-1 text-sm font-medium text-slate-900">{row.requester}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Amount</p>
                        <p className="mt-1 text-sm font-medium text-slate-900">{row.amount > 0 ? `R ${row.amount.toFixed(2)}` : 'Free booking'}</p>
                      </div>
                    </div>

                    {row.description && (
                      <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Notes</p>
                        <p className="mt-1 text-sm leading-6 text-slate-600">{row.description}</p>
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2">{renderReviewActions(row, true)}</div>
                  </article>
                ))}
              </div>

              <div className="mt-6 hidden overflow-hidden rounded-[20px] border border-slate-200 lg:block">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Booking</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Student</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Date</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {filteredRows.map((row) => (
                        <tr key={row.id} className="align-top transition hover:bg-slate-50/80">
                          <td className="px-6 py-5">
                            <div className="space-y-2">
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-semibold text-slate-900">{row.sport}</span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                                  {row.amount > 0 ? `R ${row.amount.toFixed(2)}` : 'Free'}
                                </span>
                              </div>
                              <p className="text-sm text-slate-600">{row.venue}</p>
                              {row.description && <p className="max-w-md text-sm leading-6 text-slate-500">{row.description}</p>}
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-semibold text-white shadow-sm ${getAvatarColour(row.requester)}`}>
                                {getInitials(row.requester)}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-900">{row.requester}</p>
                                <p className="text-sm text-slate-500">Student</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="space-y-1">
                              <p className="text-sm font-semibold text-slate-900">{formatDate(row.date)}</p>
                              <p className="text-sm text-slate-500">{row.date.slice(11, 16) || 'Time not set'}</p>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyles(row.status)}`}>
                              {row.status}
                            </span>
                          </td>
                          <td className="px-6 py-5">{renderReviewActions(row)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </CouncilPageShell>
  );
};

export default BookingsPage;
