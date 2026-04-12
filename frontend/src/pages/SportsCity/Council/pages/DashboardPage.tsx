import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { resolveCouncilRole } from '../roleAccess';
import sportsCouncilService, { BookingTrendPoint, DashboardSummary } from '../../../../services/sportsCouncilService';
import { Skeleton } from '../../../../components/ui/skeleton';

const quickModules = [
  { label: 'Booking Desk', to: '/sports-manage/bookings' },
  { label: 'Member Hub', to: '/sports-manage/members' },
  { label: 'Task Board', to: '/sports-manage/tasks' },
  { label: 'Announcements', to: '/sports-manage/announcements' },
  { label: 'Meetings', to: '/sports-manage/meetings' },
  { label: 'Sports Setup', to: '/sports-manage/sports' },
  { label: 'Reports', to: '/sports-manage/reports' },
  { label: 'My Profile', to: '/sports-manage/profile' },
];

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<BookingTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [summaryResponse, reportsResponse] = await Promise.all([
          sportsCouncilService.getDashboardSummary(),
          sportsCouncilService.getReports(),
        ]);

        setSummary(summaryResponse);
        setTrends(reportsResponse.bookingTrends || []);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">SportsCity Council Overview</h1>
        <p className="mt-1 text-sm text-slate-500">Fresh role-based workspace for President, Secretary, Treasurer, and Council Members.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm mb-4">
        <h3 className="text-lg font-bold text-slate-900">Role Snapshot</h3>
        <p className="mt-1 text-slate-600">
          Logged in as <span className="font-bold text-slate-900">{role}</span>. Your sidebar shows only the modules your role can use.
        </p>
      </section>

      {error && <div className="council-card text-rose-700 font-semibold">{error}</div>}
      {loading && (
        <>
          <div className="council-grid council-grid-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="council-card space-y-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-9 w-16" />
              </div>
            ))}
          </div>
          <div className="council-grid council-grid-2">
            <div className="council-card space-y-3">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-72 w-full rounded-lg" />
            </div>
            <div className="council-card space-y-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-full" />
              <div className="grid grid-cols-2 gap-3 mt-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <Skeleton key={i} className="h-10 rounded-xl" />
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {!loading && summary && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <article className="council-card">
              <p className="text-xs uppercase tracking-wide font-bold text-slate-500">Total Bookings</p>
              <h3 className="text-3xl font-black mt-1">{summary.totalBookings}</h3>
            </article>
            <article className="council-card">
              <p className="text-xs uppercase tracking-wide font-bold text-slate-500">Pending Approvals</p>
              <h3 className="text-3xl font-black mt-1">{summary.pendingApprovals}</h3>
            </article>
            <article className="council-card">
              <p className="text-xs uppercase tracking-wide font-bold text-slate-500">Active Members</p>
              <h3 className="text-3xl font-black mt-1">{summary.activeMembers}</h3>
            </article>
            <article className="council-card">
              <p className="text-xs uppercase tracking-wide font-bold text-slate-500">Total Revenue</p>
              <h3 className="text-3xl font-black mt-1">RM {summary.totalRevenue.toFixed(2)}</h3>
            </article>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mt-4">
            <section className="council-card">
              <h3 className="text-lg font-black">Booking Trends</h3>
              <p>Monthly booking demand across facilities.</p>
              <div className="h-72 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="futsal" fill="#1f5faa" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="badminton" fill="#f27f28" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="basketball" fill="#178f83" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="council-card">
              <h3 className="text-lg font-black">Quick Navigation</h3>
              <p>Open the role modules directly from this command center.</p>
              <div className="grid grid-cols-2 gap-3 mt-4">
                {quickModules.map((module) => (
                  <Link
                    key={module.to}
                    to={module.to}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {module.label}
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </CouncilPageShell>
  );
};

export default DashboardPage;
