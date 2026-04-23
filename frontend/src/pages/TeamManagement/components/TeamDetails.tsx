import { useMemo, useState } from 'react';
import { Search, User, Phone, Shield, Save } from 'lucide-react';
import type { TeamMember } from '../../../types/teamManagement';
import { teamManagementService } from '../../../services/teamManagementService';

interface Props {
  members: TeamMember[];
  teamId: number;
  teamName?: string;
  currentCaptainUserId?: number;
  actorUserId: number;
  actorRole?: string;
  onPointsUpdated?: () => void;
}

export default function TeamDetails({ members, teamId, teamName, currentCaptainUserId, actorUserId, actorRole, onPointsUpdated }: Props) {
  const [query, setQuery] = useState('');
  const [draftPoints, setDraftPoints] = useState<Record<number, string>>({});
  const [savingUserId, setSavingUserId] = useState<number | null>(null);
  const [actioningUserId, setActioningUserId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');

  const nonCoachMembers = useMemo(
    () => members.filter((m) => (m.role || '').toLowerCase() !== 'coach'),
    [members],
  );

  const getMemberName = (member: TeamMember) => {
    const normalized = (member.name || '').trim();
    if (normalized) return normalized;
    if (member.studentNumber) return `Student ${member.studentNumber}`;
    if (member.userId) return `Student #${member.userId}`;
    return 'Student';
  };

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return nonCoachMembers;
    return nonCoachMembers.filter((m) => 
      getMemberName(m).toLowerCase().includes(q) || 
      (m.teamName || teamName || '').toLowerCase().includes(q) ||
      (m.phone || '').toLowerCase().includes(q) || 
      (m.role || '').toLowerCase().includes(q) ||
      String(m.points ?? 0).includes(q)
    );
  }, [nonCoachMembers, query, teamName]);

  const canManagePoints = actorRole === 'Coach' || actorRole === 'President';
  const canManageRoster = actorRole === 'Coach' || actorRole === 'President';
  const isCoachRole = (role?: string) => (role || '').toLowerCase() === 'coach';
  const isCurrentCaptain = (member: TeamMember) =>
    currentCaptainUserId ? member.userId === currentCaptainUserId : (member.role || '').toLowerCase() === 'captain';
  const displayRole = (member: TeamMember) => (isCurrentCaptain(member) ? 'Captain' : 'Member');
  const captainMember = useMemo(
    () => nonCoachMembers.find((member) => isCurrentCaptain(member)) ?? null,
    [nonCoachMembers, currentCaptainUserId],
  );
  const plainMembers = useMemo(
    () => nonCoachMembers.filter((member) => !isCurrentCaptain(member)),
    [nonCoachMembers, currentCaptainUserId],
  );

  // Design Tokens
  const thStyle = "px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-[0.1em] border-b border-slate-100";
  const tdStyle = "px-6 py-4 text-sm text-slate-600 border-b border-slate-50";

  const getDraftValue = (member: TeamMember) => {
    const existing = draftPoints[member.userId];
    return existing ?? String(member.points ?? 0);
  };

  const savePoints = async (member: TeamMember) => {
    const raw = (draftPoints[member.userId] ?? String(member.points ?? 0)).trim();
    if (raw === '') {
      setFeedback('Points cannot be empty.');
      return;
    }

    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 0) {
      setFeedback('Points must be a non-negative integer.');
      return;
    }

    setSavingUserId(member.userId);
    setFeedback('');
    try {
      await teamManagementService.assignPoints({
        actorUserId,
        teamId,
        userId: member.userId,
        points: parsed,
      });
      setFeedback(`Updated points for ${getMemberName(member)}.`);
      setDraftPoints((prev) => {
        const next = { ...prev };
        delete next[member.userId];
        return next;
      });
      await onPointsUpdated?.();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || 'Failed to update points.');
    } finally {
      setSavingUserId(null);
    }
  };

  const promoteToCaptain = async (member: TeamMember) => {
    setActioningUserId(member.userId);
    setFeedback('');
    try {
      await teamManagementService.assignCaptain({
        teamId,
        actorUserId,
        userId: member.userId,
      });
      setFeedback(`${getMemberName(member)} is now captain. Previous captain moved to member role.`);
      await onPointsUpdated?.();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || 'Failed to assign captain role.');
    } finally {
      setActioningUserId(null);
    }
  };

  const removeMember = async (member: TeamMember) => {
    setActioningUserId(member.userId);
    setFeedback('');
    try {
      await teamManagementService.removeTeamMember(teamId, member.userId, actorUserId);
      setFeedback(`${getMemberName(member)} was removed from the team.`);
      await onPointsUpdated?.();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || 'Failed to remove team member.');
    } finally {
      setActioningUserId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Directory Header */}
      <div className="px-6 py-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/30">
        <div>
          <h3 className="text-base font-bold text-slate-900">Roster Management</h3>
          <p className="text-xs text-slate-500 font-medium">Verified team members and institutional roles</p>
        </div>
        
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roster..."
            className="w-full md:w-72 bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-600 transition-all"
          />
        </div>
      </div>

      <div className="px-6 py-4 border-b border-slate-100 bg-white">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-700">Current Captain</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{captainMember ? getMemberName(captainMember) : 'Not assigned'}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600">Members List</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {plainMembers.length > 0 ? plainMembers.map((member) => getMemberName(member)).join(', ') : 'No members'}
            </p>
          </div>
        </div>
      </div>

      {/* Modern Data Grid */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-white">
              <th className={thStyle}>Member Profile</th>
              <th className={thStyle}>Contact Identity</th>
              <th className={thStyle}>Organization Role</th>
              <th className={thStyle}>Performance Points</th>
              {canManageRoster && <th className={thStyle}>Roster Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredMembers.length > 0 ? (
              filteredMembers.map((m) => (
                <tr key={m.userId} className="hover:bg-slate-50/80 transition-colors group">
                  <td className={tdStyle}>
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs shadow-sm">
                        {(getMemberName(m).charAt(0) || '?').toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 leading-none mb-1">{getMemberName(m)}</div>
                        <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active Status
                        </div>
                      </div>
                    </div>
                  </td>
                  
                  <td className={tdStyle}>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-xs font-medium">
                        <Phone size={12} className="text-slate-400" />
                        {m.phone || <span className="text-slate-300 italic">Not Provided</span>}
                      </div>
                    </div>
                  </td>

                  <td className={tdStyle}>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-tight
                      ${isCurrentCaptain(m)
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                        : 'bg-slate-100 text-slate-600 border border-slate-200'}
                    `}>
                      <Shield size={10} strokeWidth={3} />
                      {displayRole(m)}
                    </span>
                  </td>

                  <td className={tdStyle}>
                    <div className="flex items-center gap-2 justify-end sm:justify-start">
                      {isCoachRole(m.role) ? (
                        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500">
                          N/A (Coach)
                        </span>
                      ) : (
                      <input
                        type="number"
                        min={0}
                        disabled={!canManagePoints || isCoachRole(m.role)}
                        value={getDraftValue(m)}
                        onChange={(e) => setDraftPoints((prev) => ({ ...prev, [m.userId]: e.target.value }))}
                        className={`w-24 border rounded-lg px-2 py-1.5 text-sm ${
                          canManagePoints && !isCoachRole(m.role)
                            ? 'bg-white border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none'
                            : 'bg-slate-50 border-slate-100 text-slate-500'
                        }`}
                      />
                      )}
                      {canManagePoints && !isCoachRole(m.role) ? (
                        <button
                          type="button"
                          disabled={savingUserId === m.userId}
                          onClick={() => savePoints(m)}
                          className="inline-flex items-center gap-1 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg disabled:opacity-60"
                        >
                          <Save size={12} />
                          {savingUserId === m.userId ? 'Saving' : 'Save'}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-slate-500">{isCoachRole(m.role) ? 'No score' : 'pts'}</span>
                      )}
                    </div>
                  </td>

                  {canManageRoster && (
                    <td className={tdStyle}>
                      <div className="flex items-center gap-2 flex-wrap">
                        {!isCurrentCaptain(m) && (
                          <button
                            type="button"
                            disabled={actioningUserId === m.userId}
                            onClick={() => promoteToCaptain(m)}
                            className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg disabled:opacity-60"
                          >
                            Make Captain
                          </button>
                        )}

                        {isCurrentCaptain(m) && (
                          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1.5 rounded-lg">
                            Current Captain
                          </span>
                        )}

                        {!isCurrentCaptain(m) && m.userId !== actorUserId && (
                          <button
                            type="button"
                            disabled={actioningUserId === m.userId}
                            onClick={() => removeMember(m)}
                            className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg disabled:opacity-60"
                          >
                            Remove
                          </button>
                        )}

                        {isCurrentCaptain(m) || m.userId === actorUserId ? (
                          <span className="text-xs font-semibold text-slate-500">Protected</span>
                        ) : null}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={canManageRoster ? 5 : 4} className="px-6 py-20 text-center">
                   <div className="flex flex-col items-center gap-2">
                      <div className="p-4 bg-slate-50 rounded-full text-slate-300">
                        <User size={32} />
                      </div>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No matching members found</p>
                      <button onClick={() => setQuery('')} className="text-xs text-indigo-600 font-bold hover:underline">Clear search filters</button>
                   </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {feedback && (
        <div className="px-6 py-2 border-t border-slate-100 text-xs font-semibold text-slate-600 bg-slate-50/70">
          {feedback}
        </div>
      )}

      {/* Footer Stats */}
      <div className="px-6 py-3 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Displaying {filteredMembers.length} of {nonCoachMembers.length} Athletes
        </span>
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          {canManagePoints ? 'Coach/President can update player points' : 'Points managed by team leadership'}
        </span>
      </div>
    </div>
  );
}
