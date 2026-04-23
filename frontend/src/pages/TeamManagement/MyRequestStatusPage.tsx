import { useEffect, useState } from 'react';
import TeamModuleShell from './TeamModuleShell';
import { teamManagementService } from '../../services/teamManagementService';
import type { JoinRequest } from '../../types/teamManagement';
import { useAuth } from '../../context/AuthContext';

const statusClass: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-700',
  Approved: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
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
    <TeamModuleShell title="My Request Status" subtitle="Track pending, approved, or rejected join requests">
      <div className="space-y-4 max-w-4xl">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-slate-900 tracking-tight">My Team Join Requests</h2>
          <p className="mt-1 text-sm text-slate-600">All requests submitted from your account are shown below with current review status.</p>

          <div className="mt-4 grid grid-cols-3 gap-2 max-w-md">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Total</p>
              <p className="mt-1 text-sm font-black text-slate-900">{items.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-amber-50 px-3 py-2 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wide text-amber-700">Pending</p>
              <p className="mt-1 text-sm font-black text-amber-700">{items.filter((item) => item.status === 'Pending').length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-emerald-50 px-3 py-2 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Approved</p>
              <p className="mt-1 text-sm font-black text-emerald-700">{items.filter((item) => item.status === 'Approved').length}</p>
            </div>
          </div>
        </section>

        {loadError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {loadError}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="space-y-2">
          {loading && <p className="text-sm text-slate-500">Loading your requests...</p>}

          {items.map((item) => (
            <div key={item.id} className="border border-slate-200 rounded-xl p-3 flex justify-between items-center gap-3">
              <div>
                <p className="font-semibold">{item.teamName || `Team #${item.teamId}`}</p>
                <p className="text-sm text-slate-500">{item.studentName} • {item.studentNumber}</p>
                <p className="text-sm text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs ${statusClass[item.status] || 'bg-slate-100 text-slate-700'}`}>{item.status}</span>
            </div>
          ))}

          {!loading && items.length === 0 && (
            <p className="text-sm text-slate-500">No join requests found yet.</p>
          )}
          </div>
        </section>
        </div>
    </TeamModuleShell>
  );
}
