import { useState } from 'react';
import TeamModuleShell from './TeamModuleShell';
import { teamManagementService } from '../../services/teamManagementService';
import type { JoinRequest } from '../../types/teamManagement';

const statusClass: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-700',
  Approved: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
};

export default function MyRequestStatusPage() {
  const [phone, setPhone] = useState('');
  const [items, setItems] = useState<JoinRequest[]>([]);

  return (
    <TeamModuleShell title="My Request Status" subtitle="Track pending, approved, or rejected join requests">
      <div className="max-w-3xl bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex gap-2">
          <input className="flex-1 border rounded-lg px-3 py-2" placeholder="Enter your phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <button
            className="bg-slate-800 text-white px-4 py-2 rounded-lg"
            onClick={async () => {
              const res = await teamManagementService.getMyJoinRequests(phone);
              setItems(res);
            }}
          >
            Check
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {items.map((item) => (
            <div key={item.id} className="border rounded-xl p-3 flex justify-between items-center">
              <div>
                <p className="font-semibold">{item.name} - Team #{item.teamId}</p>
                <p className="text-sm text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs ${statusClass[item.status] || 'bg-slate-100 text-slate-700'}`}>{item.status}</span>
            </div>
          ))}
        </div>
      </div>
    </TeamModuleShell>
  );
}
