import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { BookingTrendPoint, DashboardSummary } from '../../../../services/sportsCouncilService';

const quickModules = [
  { label: 'Bookings', to: '/sports-manage/bookings' },
  { label: 'Tasks', to: '/sports-manage/tasks' },
  { label: 'Points', to: '/sports-manage/points' },
  { label: 'Attendance', to: '/sports-manage/attendance' },
  { label: 'Teams', to: '/sports-manage/teams' },
  { label: 'Events', to: '/sports-manage/events' },
  { label: 'Reports', to: '/sports-manage/reports' },
  { label: 'Activity Log', to: '/sports-manage/activity-log' },
];

const DashboardPage: React.FC = () => {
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
      title="Dashboard"
      description="Single entry point with clear summaries and quick navigation to every sports council module."
    >
      {error && <div className="council-card text-rose-700 font-semibold">{error}</div>}
      {loading && <div className="council-card">Loading dashboard...</div>}

      {!loading && summary && (
        <>
          <div className="council-grid council-grid-4">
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

          <div className="council-grid council-grid-2">
            <section className="council-card">
              <h3 className="text-lg font-black">Booking Trends</h3>
              <p>Monthly request pattern by sport type</p>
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
              <p>Open modules directly from the command center</p>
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
