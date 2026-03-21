import React, { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { BookingTrendPoint, DashboardSummary } from '../../../../services/sportsCouncilService';

const ReportsPage: React.FC = () => {
  const [trends, setTrends] = useState<BookingTrendPoint[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [reportsResponse, summaryResponse] = await Promise.all([
          sportsCouncilService.getReports(),
          sportsCouncilService.getDashboardSummary(),
        ]);

        setTrends(reportsResponse.bookingTrends);
        setSummary(summaryResponse);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load reports.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <CouncilPageShell
      title="Reports and Analytics"
      description="Visual analytics for booking trends, member performance momentum, and revenue overview."
    >
      {error && <div className="council-card text-rose-700 font-semibold">{error}</div>}
      {loading ? (
        <div className="council-card">Loading reports...</div>
      ) : (
        <div className="council-grid council-grid-2">
          <section className="council-card">
            <h3>Booking Trend Analytics</h3>
            <p>Demand movement by sport category over time.</p>
            <div className="h-72 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="futsal" stackId="1" stroke="#1f5faa" fill="#a5c8ff" />
                  <Area type="monotone" dataKey="badminton" stackId="1" stroke="#f27f28" fill="#ffd7b6" />
                  <Area type="monotone" dataKey="basketball" stackId="1" stroke="#178f83" fill="#b8efe3" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="council-card">
            <h3>Highlights</h3>
            <p>Fast monthly summaries for leadership meetings.</p>
            <ul className="space-y-3 mt-4">
              <li className="rounded-xl border border-slate-200 p-3">
                <p className="text-sm text-slate-500">Total bookings</p>
                <p className="text-xl font-black text-slate-800">{summary?.totalBookings ?? 0}</p>
              </li>
              <li className="rounded-xl border border-slate-200 p-3">
                <p className="text-sm text-slate-500">Pending approvals</p>
                <p className="text-xl font-black text-slate-800">{summary?.pendingApprovals ?? 0}</p>
              </li>
              <li className="rounded-xl border border-slate-200 p-3">
                <p className="text-sm text-slate-500">Revenue</p>
                <p className="text-xl font-black text-emerald-700">RM {summary?.totalRevenue.toFixed(2) ?? '0.00'}</p>
              </li>
            </ul>
          </section>
        </div>
      )}
    </CouncilPageShell>
  );
};

export default ReportsPage;
