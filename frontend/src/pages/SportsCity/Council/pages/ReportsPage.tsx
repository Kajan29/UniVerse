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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Reports and Analytics</h1>
        <p className="mt-1 text-sm text-slate-500">Secretary and Treasurer reporting workspace with booking trend, operational volume, and revenue summaries.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm mb-4">
        <h3 className="text-lg font-bold text-slate-900">Reporting Role Context</h3>
        <p className="mt-1 text-slate-600">
          Active role: <span className="font-bold text-slate-900">{role}</span>. This module provides the data slice needed for monthly council updates.
        </p>
      </section>

      {canPostReport && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm mb-4">
          <h3 className="text-lg font-bold text-slate-900">Post Council Report</h3>
          <p className="mt-1 text-slate-600">Share report updates for council members, president, and treasurer/secretary roles.</p>
          <textarea
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="Write today's report update"
            className="mt-3 min-h-24 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            onClick={postReport}
            className="mt-3 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
          >
            Post Report
          </button>
        </section>
      )}

      {postedReports.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm mb-4">
          <h3 className="text-lg font-bold text-slate-900">Posted Reports</h3>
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

                    <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
                      <h3 className="text-xl font-semibold tracking-tight text-slate-900">Highlights</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-600">Fast monthly summaries for leadership meetings.</p>
                      <ul className="mt-5 space-y-3">
                        <li className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                          <p className="text-sm font-medium text-slate-500">Total bookings</p>
                          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{summary?.totalBookings ?? 0}</p>
                        </li>
                        <li className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                          <p className="text-sm font-medium text-slate-500">Pending approvals</p>
                          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{summary?.pendingApprovals ?? 0}</p>
                        </li>
                        <li className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                          <p className="text-sm font-medium text-slate-500">Revenue</p>
                          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">RM {summary?.totalRevenue.toFixed(2) ?? '0.00'}</p>
                        </li>
                      </ul>
                    </section>
                  </div>
                )}

                <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="text-xl font-semibold tracking-tight text-slate-900">Stored Reports</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">All uploaded council reports remain available for later review and download.</p>
                  <div className="mt-5 space-y-3">
                    {reports.length === 0 && (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-6 text-sm text-slate-500">
                        No reports have been uploaded yet.
                      </div>
                    )}
                    {reports.map((item) => (
                      <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:p-5">
                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                          <div className="min-w-0">
                            <p className="text-base font-semibold text-slate-900">{item.title}</p>
                            <p className="mt-1 text-sm text-slate-500">
                              {item.reportType} report - {item.fileName} - {formatFileSize(item.fileSize)}
                            </p>
                            {item.summary && <p className="mt-3 text-sm leading-6 text-slate-700">{item.summary}</p>}
                            <p className="mt-3 text-xs text-slate-500">
                              Uploaded by {item.uploadedByName} ({item.uploadedByRole}) on {new Date(item.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <button
                            onClick={() => void downloadReport(item)}
                            className="inline-flex h-10 w-fit items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
                          >
                            Download
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      </section>
    </CouncilPageShell>
  );
};

export default ReportsPage;
