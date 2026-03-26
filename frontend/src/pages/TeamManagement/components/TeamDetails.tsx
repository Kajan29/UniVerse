import { useMemo, useState } from 'react';
import { Search, User, Phone, Shield, Filter, MoreHorizontal, Mail } from 'lucide-react';
import type { TeamMember } from '../../../types/teamManagement';
import PanelCard from './ui/PanelCard';

interface Props {
  members: TeamMember[];
}

export default function TeamDetails({ members }: Props) {
  const [query, setQuery] = useState('');

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => 
      m.name.toLowerCase().includes(q) || 
      (m.phone || '').toLowerCase().includes(q) || 
      (m.role || '').toLowerCase().includes(q)
    );
  }, [members, query]);

  // Design Tokens
  const thStyle = "px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-[0.1em] border-b border-slate-100";
  const tdStyle = "px-6 py-4 text-sm text-slate-600 border-b border-slate-50";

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

      {/* Modern Data Grid */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-white">
              <th className={thStyle}>Member Profile</th>
              <th className={thStyle}>Contact Identity</th>
              <th className={thStyle}>Organization Role</th>
              <th className={`${thStyle} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredMembers.length > 0 ? (
              filteredMembers.map((m) => (
                <tr key={m.userId} className="hover:bg-slate-50/80 transition-colors group">
                  <td className={tdStyle}>
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs shadow-sm">
                        {m.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 leading-none mb-1">{m.name}</div>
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
                      ${m.role?.toLowerCase() === 'captain' || m.role?.toLowerCase() === 'admin' 
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                        : 'bg-slate-100 text-slate-600 border border-slate-200'}
                    `}>
                      <Shield size={10} strokeWidth={3} />
                      {m.role || 'Member'}
                    </span>
                  </td>

                  <td className={`${tdStyle} text-right`}>
                    <button className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-all">
                      <MoreHorizontal size={18} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-20 text-center">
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

      {/* Footer Stats */}
      <div className="px-6 py-3 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Displaying {filteredMembers.length} of {members.length} Athletes
        </span>
        <div className="flex gap-2">
            <button className="px-3 py-1 text-[10px] font-bold uppercase border border-slate-200 bg-white rounded hover:bg-slate-50 transition-colors">Export CSV</button>
        </div>
      </div>
    </div>
  );
}