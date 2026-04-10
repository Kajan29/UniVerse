import React, { useEffect, useMemo, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { hasCouncilPermission, resolveCouncilRole } from '../roleAccess';
import sportsCouncilService, { CouncilUserItem } from '../../../../services/sportsCouncilService';
import { Skeleton } from '../../../../components/ui/skeleton';

const MembersPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
  const canManage = hasCouncilPermission(role, 'members:manage');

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
    const value = query.toLowerCase().trim();
    if (!value) return members;

    return members.filter((member) => {
      return member.name.toLowerCase().includes(value)
        || member.email.toLowerCase().includes(value)
        || member.role.toLowerCase().includes(value);
    });
  }, [members, query]);

  const updateMemberRole = (memberId: number, nextRole: string) => {
    setMembers((prev) => prev.map((member) => (member.id === memberId ? { ...member, role: nextRole } : member)));
  };

  const removeMember = (memberId: number) => {
    setMembers((prev) => prev.filter((member) => member.id !== memberId));
  };

  return (
    <CouncilPageShell
      title="Member Hub"
      description="Shared view of council members, with management actions reserved for President."
    >
      <section className="council-card">
        <h3>Member Directory</h3>
        <p>Search by name, role, or email to quickly verify council structure.</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span>
          {canManage ? ' - You can manage council membership.' : ' - View-only member access.'}
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search members by name, email, or role"
          className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2"
        />

        {error && <div className="mt-3 font-semibold text-rose-700">{error}</div>}
        {loading && (
          <div className="mt-4 space-y-2">
            {/* Table header skeleton */}
            <div className="grid grid-cols-4 gap-3 pb-2 border-b border-slate-200">
              {['Name', 'Email', 'Role', 'Actions'].map((h) => (
                <Skeleton key={h} className="h-3 w-16" />
              ))}
            </div>
            {/* Row skeletons */}
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="grid grid-cols-4 gap-3 py-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        )}

        {!loading && (
          <table className="council-table mt-3">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((member) => (
                <tr key={member.id}>
                  <td>{member.name}</td>
                  <td>{member.email}</td>
                  <td>{member.role}</td>
                  <td>
                    {canManage ? (
                      <div className="flex gap-2">
                        <select
                          value={member.role}
                          onChange={(e) => updateMemberRole(member.id, e.target.value)}
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          <option value="President">President</option>
                          <option value="Secretary">Secretary</option>
                          <option value="Treasurer">Treasurer</option>
                          <option value="Council Member">Council Member</option>
                        </select>
                        <button
                          className="rounded bg-rose-600 px-2 py-1 text-xs font-semibold text-white"
                          onClick={() => removeMember(member.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default MembersPage;
