import { useState } from 'react';
import type { TeamMatch } from '../../../types/teamManagement';
import { teamManagementService } from '../../../services/teamManagementService';
import PanelCard from './ui/PanelCard';
import PrimaryButton from './ui/PrimaryButton';

interface Props {
  teamId: number;
  userId: number;
  sportType: string;
  onCreated: (created: TeamMatch) => void;
}

export default function CreateMatch({ teamId, userId, sportType, onCreated }: Props) {
  const [form, setForm] = useState({ matchTitle: '', purpose: '', opponent: '', matchDate: '', notes: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <PanelCard title="Create Match" subtitle="Match will be created as Pending Booking">
      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-slate-600">Sport Type</label>
          <input value={sportType} disabled className="w-full mt-1 border rounded-lg px-3 py-2 bg-slate-50" />
        </div>
        <div>
          <label className="text-sm text-slate-600">Match Title</label>
          <input value={form.matchTitle} onChange={(e) => setForm({ ...form, matchTitle: e.target.value })} className="w-full mt-1 border rounded-lg px-3 py-2" placeholder="Friendly Football Match" />
        </div>
        <div>
          <label className="text-sm text-slate-600">Purpose</label>
          <input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="w-full mt-1 border rounded-lg px-3 py-2" placeholder="Practice before inter-university event" />
        </div>
        <div>
          <label className="text-sm text-slate-600">Opponent Name</label>
          <input value={form.opponent} onChange={(e) => setForm({ ...form, opponent: e.target.value })} className="w-full mt-1 border rounded-lg px-3 py-2" placeholder="CSE Titans" />
        </div>
        <div>
          <label className="text-sm text-slate-600">Match Date</label>
          <input type="datetime-local" value={form.matchDate} onChange={(e) => setForm({ ...form, matchDate: e.target.value })} className="w-full mt-1 border rounded-lg px-3 py-2" />
        </div>
        <div className="md:col-span-2">
          <label className="text-sm text-slate-600">Notes (optional)</label>
          <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full mt-1 border rounded-lg px-3 py-2" rows={3} placeholder="Any special requirements or notes" />
        </div>
      </div>

      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}

      <div className="mt-3 flex justify-end">
        <PrimaryButton
          disabled={loading}
          onClick={async () => {
            if (!form.matchTitle || !form.purpose || !form.opponent || !form.matchDate) {
              setError('Please fill all required fields.');
              return;
            }
            setError('');
            setLoading(true);
            try {
              const created = await teamManagementService.createMatch({
                actorUserId: userId,
                teamId,
                matchTitle: form.matchTitle,
                purpose: form.purpose,
                opponent: form.opponent,
                matchDate: form.matchDate,
                notes: form.notes || undefined,
              });
              setForm({ matchTitle: '', purpose: '', opponent: '', matchDate: '', notes: '' });
              onCreated(created);
            } catch (err: any) {
              setError(err?.response?.data?.message || 'Failed to create match.');
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? 'Creating...' : 'Create Match'}
        </PrimaryButton>
      </div>
    </PanelCard>
  );
}
