import { useState } from 'react';
import { Calendar, Users, Info, Plus, ChevronRight, Activity, Target, Shield, Clock, MapPin } from 'lucide-react';
import type { TeamMatch } from '../../../types/teamManagement';
import { teamManagementService } from '../../../services/teamManagementService';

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
  
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  // Professional Design Tokens
  const inputStyle = "w-full bg-white border border-slate-200 rounded-md px-4 py-2.5 text-sm text-slate-900 ring-offset-white transition-all placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600";
  const labelStyle = "block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5";
  const sectionHeader = "text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-6 flex items-center gap-2";

  const handleCreate = async () => {
    if (!form.matchTitle || !form.opponent || !form.matchDate) {
      setError('Required fields must be populated before initialization.');
      return;
    }
    setLoading(true);
    try {
      const created = await teamManagementService.createMatch({
        actorUserId: userId,
        teamId,
        ...form
      });
      onCreated(created);
    } catch (err: any) {
      setError('System connection error. Please verify network status.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white border border-slate-200 shadow-sm rounded-xl overflow-hidden font-sans">
      {/* Top Navigation Bar */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-2 bg-indigo-600 rounded-lg text-white">
            <Activity size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Match Configuration</h2>
            <p className="text-[11px] text-slate-500 font-medium">Department of Athletics • {sportType}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-tighter">
                <Shield size={12} /> Active Session
            </span>
        </div>
      </div>

      <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-12">
        {/* Left: Configuration Form */}
        <div className="md:col-span-2 space-y-8">
          
          <section>
            <h3 className={sectionHeader}><Users size={16} className="text-slate-400"/> Primary Details</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 md:col-span-1">
                <label className={labelStyle}>Match Identity</label>
                <input 
                  value={form.matchTitle}
                  onChange={(e) => setForm({...form, matchTitle: e.target.value})}
                  className={inputStyle} 
                  placeholder="e.g. Regional Qualifier" 
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className={labelStyle}>Competing Institution</label>
                <input 
                  value={form.opponent}
                  onChange={(e) => setForm({...form, opponent: e.target.value})}
                  className={inputStyle} 
                  placeholder="Opponent Name" 
                />
              </div>
            </div>
          </section>

          <section>
            <h3 className={sectionHeader}><Target size={16} className="text-slate-400"/> Strategic Framework</h3>
            <div className="space-y-4">
                <div>
                    <label className={labelStyle}>Engagement Objective</label>
                    <input 
                        value={form.purpose}
                        onChange={(e) => setForm({...form, purpose: e.target.value})}
                        className={inputStyle} 
                        placeholder="Briefly state the goal (e.g., Tactical Training, League Points)"
                    />
                </div>
                <div>
                    <label className={labelStyle}>Operational Briefing</label>
                    <textarea 
                        value={form.notes}
                        onChange={(e) => setForm({...form, notes: e.target.value})}
                        className={`${inputStyle} min-h-[100px] resize-none`} 
                        placeholder="Internal logistics, gear requirements, or meeting points..."
                    />
                </div>
            </div>
          </section>
        </div>

        {/* Right: Sidebar Metadata */}
        <div className="space-y-6">
            <section className="bg-slate-50 border border-slate-200 p-5 rounded-lg">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4">Scheduling</h3>
                <div className="space-y-4">
                    <div>
                        <label className={labelStyle}><Clock size={12} className="inline mr-1"/> Date & Time</label>
                        <input 
                            type="datetime-local" 
                            min={nowLocal}
                            value={form.matchDate}
                            onChange={(e) => setForm({...form, matchDate: e.target.value})}
                            className={`${inputStyle} bg-white shadow-sm border-slate-300`} 
                        />
                    </div>
                    <div className="pt-2">
                         <div className="flex gap-3 items-start p-3 bg-white rounded border border-slate-200">
                            <Info size={16} className="text-indigo-500 shrink-0 mt-0.5" />
                            <p className="text-[11px] text-slate-600 leading-relaxed">
                                <strong>Protocol:</strong> All rostered athletes will receive a notification via the secure channel once initialized.
                            </p>
                         </div>
                    </div>
                </div>
            </section>

            <div className="p-4 border border-dashed border-slate-300 rounded-lg opacity-60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Workflow Status</span>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                    Pending Validation
                </div>
            </div>
        </div>
      </div>

      {/* Footer: Submission */}
      <div className="px-8 py-5 bg-white border-t border-slate-100 flex items-center justify-between">
        <div className="flex-1">
            {error && (
                <p className="text-xs font-semibold text-rose-600 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                    {error}
                </p>
            )}
        </div>
        
        <div className="flex items-center gap-4">
          <button className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors">
            Save Draft
          </button>
          <button 
            disabled={loading}
            onClick={handleCreate}
            className="bg-indigo-600 text-white px-6 py-2.5 rounded-md text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 shadow-sm transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? 'Processing...' : (
              <>
                Create Match
                <ChevronRight size={14} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}