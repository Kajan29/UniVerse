import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Clock3, ShieldAlert, Sparkles } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import { teamManagementService } from '../../services/teamManagementService';
import type { JoinRequest } from '../../types/teamManagement';
import { useAuth } from '../../context/AuthContext';

const statusClass: Record<string, string> = {
  Pending: 'border-amber-200 bg-amber-50 text-amber-700',
  Approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Rejected: 'border-rose-200 bg-rose-50 text-rose-700',
};

export default function MyRequestStatusPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<JoinRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await teamManagementService.getMyJoinRequests();
        setItems(res);
      } catch (error: any) {
        setLoadError(error?.response?.data?.message || 'Failed to load your requests.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user?.id]);

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#edf2f9_70%,#e8eff8_100%)]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-10 pt-24">
        <div className="max-w-5xl space-y-5">
        <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(14,116,144,0.14),transparent_38%),radial-gradient(circle_at_90%_10%,rgba(249,115,22,0.16),transparent_42%)]" />
          <div className="relative px-5 py-5 md:px-7 md:py-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-cyan-700">
                  <Sparkles size={12} />
                  Request Monitor
                </p>
                <h2 className="mt-3 text-2xl font-black leading-tight tracking-tight text-slate-900 [font-family:Georgia,'Times_New_Roman',serif]">
                  Join Request Journey
                </h2>
                <p className="mt-1.5 text-sm font-medium text-slate-600">
                  Follow every team application from submit time to final decision.
                </p>
              </div>
              <Link
                to="/team-management/join"
                className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 transition hover:border-cyan-300 hover:text-cyan-700"
              >
                Submit New Request
              </Link>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-500">Total</p>
                <p className="mt-1 text-xl font-black text-slate-900">{items.length}</p>
                <p className="mt-1 text-[11px] text-slate-500">Requests submitted</p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.12em] text-amber-700">
                  <Clock3 size={12} />
                  Pending
                </p>
                <p className="mt-1 text-xl font-black text-amber-700">{items.filter((item) => item.status === 'Pending').length}</p>
                <p className="mt-1 text-[11px] text-amber-700/80">Waiting for review</p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.12em] text-emerald-700">
                  <CheckCircle2 size={12} />
                  Approved
                </p>
                <p className="mt-1 text-xl font-black text-emerald-700">{items.filter((item) => item.status === 'Approved').length}</p>
                <p className="mt-1 text-[11px] text-emerald-700/80">Accepted requests</p>
              </div>
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.12em] text-rose-700">
                  <ShieldAlert size={12} />
                  Rejected
                </p>
                <p className="mt-1 text-xl font-black text-rose-700">{items.filter((item) => item.status === 'Rejected').length}</p>
                <p className="mt-1 text-[11px] text-rose-700/80">Needs a new attempt</p>
              </div>
            </div>
          </div>
        </section>

        {loadError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {loadError}
          </div>
        )}

        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-black tracking-tight text-slate-900 [font-family:Georgia,'Times_New_Roman',serif]">Activity Timeline</h3>
              <p className="text-xs font-medium text-slate-500">Most recent application activity from your account</p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.1em] text-slate-500">
              {items.length} entries
            </span>
          </div>

          <div className="space-y-3">
            {loading && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-500">
                Loading your requests...
              </div>
            )}

            {items.map((item) => (
              <article
                key={item.id}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white px-4 py-4 transition hover:border-cyan-200 hover:shadow-sm md:px-5"
              >
                <div className="pointer-events-none absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-cyan-400 to-orange-400 opacity-0 transition group-hover:opacity-100" />
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold leading-tight text-slate-900">{item.teamName || `Team #${item.teamId}`}</p>
                    <p className="mt-1 text-sm font-medium text-slate-500">
                      {item.studentName} | {item.studentNumber}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <CalendarClock size={13} />
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-black uppercase tracking-[0.08em] ${
                      statusClass[item.status] || 'border-slate-200 bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </article>
            ))}

            {!loading && items.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-10 text-center">
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-slate-400">No requests yet</p>
                <p className="mt-1 text-sm text-slate-500">You have not submitted a team join request from this account.</p>
                <Link
                  to="/team-management/join"
                  className="mt-4 inline-flex items-center rounded-lg bg-cyan-600 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-cyan-700"
                >
                  Go to Join Team
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
      </main>
    </div>
  );
}
