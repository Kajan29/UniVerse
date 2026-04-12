import React, { useEffect, useMemo, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { resolveCouncilRole } from '../roleAccess';
import sportsCouncilService, { CouncilUserItem } from '../../../../services/sportsCouncilService';
import { Skeleton } from '../../../../components/ui/skeleton';

/* ─── Helpers ────────────────────────────────────────────────────────────── */

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

const AVATAR_COLORS = [
  'bg-blue-500',
  'bg-violet-500',
  'bg-emerald-500',
  'bg-rose-500',
  'bg-amber-500',
  'bg-sky-500',
  'bg-pink-500',
  'bg-teal-500',
];

const getAvatarColor = (name: string) =>
  AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

type RoleMeta = { badge: string; dot: string; label: string };

const getRoleMeta = (roleName: string): RoleMeta => {
  const r = roleName.toLowerCase();
  if (r.includes('president'))
    return { badge: 'bg-violet-50 text-violet-700', dot: 'bg-violet-500', label: roleName };
  if (r.includes('secretary'))
    return { badge: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500', label: roleName };
  if (r.includes('treasurer'))
    return { badge: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500', label: roleName };
  return { badge: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', label: roleName };
};

const isExec = (role: string) => {
  const r = role.toLowerCase();
  return r.includes('president') || r.includes('secretary') || r.includes('treasurer');
};

/* ─── Page ───────────────────────────────────────────────────────────────── */

const MembersPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);

  const [members, setMembers] = useState<CouncilUserItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const rows = await sportsCouncilService.getUsers();
        setMembers(rows);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load members.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    const v = query.toLowerCase().trim();
    if (!v) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(v) ||
        m.email.toLowerCase().includes(v) ||
        m.role.toLowerCase().includes(v),
    );
  }, [members, query]);

  const stats = useMemo(() => {
    const exec = members.filter((m) => isExec(m.role)).length;
    return { total: members.length, exec, general: members.length - exec };
  }, [members]);

  return (
    <CouncilPageShell title="" description="">

      {/* ── Top bar ── */}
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

      {/* ── Heading ── */}
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Member Directory
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          All registered council members and executive appointments
        </p>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Total Members"
          value={loading ? '—' : stats.total}
          iconBg="bg-blue-50"
          iconStroke="stroke-blue-500"
          valueColor="text-blue-700"
          icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
          }
        />
        <StatCard
          label="Executive Board"
          value={loading ? '—' : stats.exec}
          iconBg="bg-violet-50"
          iconStroke="stroke-violet-500"
          valueColor="text-violet-700"
          icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
          }
        />
        <StatCard
          label="Active Council"
          value={loading ? '—' : stats.general}
          iconBg="bg-emerald-50"
          iconStroke="stroke-emerald-500"
          valueColor="text-emerald-700"
          icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          }
        />
      </div>

      {/* ── Main table card ── */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="11" cy="11" r="8" />
              <path strokeLinecap="round" d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
              placeholder="Search by name, email or role…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          {!loading && !error && (
            <span className="shrink-0 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-500">
              {filtered.length} of {members.length} members
            </span>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th className="px-5 py-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">Student</th>
                    <th className="px-5 py-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">Appointment</th>
                    <th className="hidden md:table-cell px-5 py-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                    <th className="px-5 py-3 text-right text-[11px] font-bold uppercase tracking-widest text-slate-400">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((m) => {
                    const { badge, dot, label } = getRoleMeta(m.role);
                    return (
                      <tr key={m.id} className="group transition-colors hover:bg-blue-50/30">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white ${getAvatarColor(m.name)}`}>
                              {getInitials(m.name)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                                {m.name}
                              </p>
                              <p className="text-xs text-slate-400 font-medium leading-snug">{m.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${badge}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                            {label}
                          </span>
                        </td>
                        <td className="hidden md:table-cell px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-emerald-400" />
                            <span className="text-xs font-semibold text-slate-500">Active</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-400 transition hover:bg-blue-50 hover:text-blue-600">
                            View profile
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-24 text-center">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                          <svg className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </div>
                        <p className="text-sm font-bold text-slate-700">No members found</p>
                        <p className="mt-1 text-xs text-slate-400">Try a different name, email, or role.</p>
                        <button
                          onClick={() => setQuery('')}
                          className="mt-4 rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold text-blue-600 hover:bg-blue-100 transition"
                        >
                          Clear search
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filtered.length > 0 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                <p className="text-xs text-slate-400 font-medium">
                  Showing {filtered.length} member{filtered.length !== 1 ? 's' : ''}
                </p>
                <p className="text-xs font-semibold text-slate-300">
                  University Sports Council · {new Date().getFullYear()}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </CouncilPageShell>
  );
};

/* ─── Sub-components ─────────────────────────────────────────────────────── */

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  iconBg: string;
  iconStroke: string;
  valueColor: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, iconBg, iconStroke, valueColor }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
      <svg className={`h-5 w-5 ${iconStroke}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        {icon}
      </svg>
    </div>
    <p className={`text-3xl font-extrabold tracking-tight ${valueColor}`}>{value}</p>
    <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-400">{label}</p>
  </div>
);

const LoadingSkeleton: React.FC = () => (
  <div className="divide-y divide-slate-50">
    {[1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-2.5 w-24" />
          </div>
        </div>
        <Skeleton className="h-6 w-20 rounded-lg" />
        <Skeleton className="hidden md:block h-4 w-12" />
        <Skeleton className="h-7 w-24 rounded-lg" />
      </div>
    ))}
  </div>
);

const ErrorState: React.FC<{ message: string }> = ({ message }) => (
  <div className="py-24 text-center">
    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50">
      <svg className="h-6 w-6 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
    </div>
    <p className="text-sm font-bold text-slate-700">{message}</p>
    <button
      onClick={() => window.location.reload()}
      className="mt-4 rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 transition"
    >
      Try again
    </button>
  </div>
);

export default MembersPage;