import React, { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { resolveCouncilRole } from '../roleAccess';
import sportsCouncilService, { BookingTrendPoint, DashboardSummary } from '../../../../services/sportsCouncilService';
import { Skeleton } from '../../../../components/ui/skeleton';

interface PostedReport {
  id: number;
  message: string;
  postedBy: string;
  postedAt: string;
}

const REPORT_STORAGE_KEY = 'sportsCouncilPostedReports';

const readReports = (): PostedReport[] => {
  try {
    const raw = localStorage.getItem(REPORT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const ReportsPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
  const canPostReport = role === 'Secretary' || role === 'Treasurer';
  const [trends, setTrends] = useState<BookingTrendPoint[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportText, setReportText] = useState('');
  const [postedReports, setPostedReports] = useState<PostedReport[]>(() => readReports());

  const postReport = () => {
    if (!canPostReport) return;
    const message = reportText.trim();
    if (!message) return;

    const name = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email || 'Unknown';
    const next: PostedReport = {
      id: Date.now(),
      message,
      postedBy: name,
      postedAt: new Date().toISOString(),
    };

    const updated = [next, ...postedReports];
    setPostedReports(updated);
    localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(updated));
    setReportText('');
  };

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
      description="Secretary and Treasurer reporting workspace with booking trend, operational volume, and revenue summaries."
    >
      <section className="council-card mb-4">
        <h3 className="text-lg font-black">Reporting Role Context</h3>
        <p className="mt-1 text-slate-600">
          Active role: <span className="font-bold text-slate-900">{role}</span>. This module provides the data slice needed for monthly council updates.
        </p>
      </section>

      {canPostReport && (
        <section className="council-card mb-4">
          <h3 className="text-lg font-black">Post Council Report</h3>
          <p className="mt-1 text-slate-600">Share report updates for council members, president, and treasurer/secretary roles.</p>
          <textarea
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="Write today's report update"
            className="mt-3 min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <button
            onClick={postReport}
            className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white"
          >
            Post Report
          </button>
        </section>
      )}

      {postedReports.length > 0 && (
        <section className="council-card mb-4">
          <h3 className="text-lg font-black">Posted Reports</h3>
          <div className="mt-3 space-y-3">
            {postedReports.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-200 p-3">
                <p className="text-sm text-slate-700">{item.message}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Posted by <span className="font-semibold text-slate-700">{item.postedBy}</span> on {new Date(item.postedAt).toLocaleString()}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {error && <div className="council-card text-rose-700 font-semibold">{error}</div>}
      {loading ? (
        <div className="council-grid council-grid-2">
          <div className="council-card space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-72 w-full rounded-lg" />
          </div>
          <div className="council-card space-y-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-full" />
            <div className="space-y-3 mt-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-7 w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>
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
