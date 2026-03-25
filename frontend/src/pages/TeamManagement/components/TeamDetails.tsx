import { useMemo, useState } from 'react';
import type { TeamMember } from '../../../types/teamManagement';
import PanelCard from './ui/PanelCard';
import DataTable from './ui/DataTable';

interface Props {
  members: TeamMember[];
}

export default function TeamDetails({ members }: Props) {
  const [query, setQuery] = useState('');

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => m.name.toLowerCase().includes(q) || (m.phone || '').toLowerCase().includes(q) || (m.role || '').toLowerCase().includes(q));
  }, [members, query]);

  return (
    <PanelCard title="Team Details" subtitle="Member Name, Phone Number, and Role">
      <div className="mb-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search members"
          className="w-full md:w-72 border rounded-lg px-3 py-2 text-sm"
        />
      </div>
      <DataTable headers={['Name', 'Phone Number', 'Role']}>
        {filteredMembers.map((m) => (
          <tr key={m.userId} className="text-slate-700">
            <td className="px-3 py-2">{m.name}</td>
            <td className="px-3 py-2">{m.phone || '-'}</td>
            <td className="px-3 py-2">
              <span className="inline-flex px-2 py-1 rounded-full text-xs bg-slate-100">{m.role}</span>
            </td>
          </tr>
        ))}
      </DataTable>
    </PanelCard>
  );
}
