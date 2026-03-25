import { useEffect, useState } from 'react';
import TeamModuleShell from './TeamModuleShell';
import { teamManagementService } from '../../services/teamManagementService';
import { useAuth } from '../../context/AuthContext';
import type { TeamInfo } from '../../types/teamManagement';

export default function JoinTeamPage() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<TeamInfo[]>([]);
  const [form, setForm] = useState({ name: '', phone: '', sportType: '', teamId: 0, message: '' });
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const load = async () => {
      const allTeams = await teamManagementService.getAllTeams();
      setTeams(allTeams);
      if (allTeams.length > 0) {
        setForm((prev) => ({ ...prev, teamId: allTeams[0].id, sportType: allTeams[0].sportType }));
      }
    };
    load();
  }, [user?.id]);

  return (
    <TeamModuleShell title="Join Team" subtitle="Submit your request to join a sports team">
      <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <input className="border rounded-lg px-3 py-2" placeholder="Student Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="border rounded-lg px-3 py-2" placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="border rounded-lg px-3 py-2" placeholder="Selected Sport" value={form.sportType} onChange={(e) => setForm({ ...form, sportType: e.target.value })} />
          <select className="border rounded-lg px-3 py-2" value={form.teamId} onChange={(e) => setForm({ ...form, teamId: Number(e.target.value) })}>
            <option value={0}>Select Team</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <textarea className="mt-3 w-full border rounded-lg px-3 py-2" rows={4} placeholder="Optional message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
        <button
          className="mt-3 bg-indigo-600 text-white px-4 py-2 rounded-lg"
          onClick={async () => {
            try {
              await teamManagementService.createJoinRequest({
                name: form.name,
                phone: form.phone,
                sportType: form.sportType,
                teamId: form.teamId,
                message: form.message || undefined,
              });
              setFeedback('Request submitted successfully.');
            } catch (error: any) {
              setFeedback(error?.response?.data?.message || 'Failed to submit request.');
            }
          }}
        >
          Submit Request
        </button>
        {feedback && <p className="mt-3 text-sm text-slate-700">{feedback}</p>}
      </div>
    </TeamModuleShell>
  );
}
