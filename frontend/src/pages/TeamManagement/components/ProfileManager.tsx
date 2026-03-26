import { useState, useEffect } from 'react';
import { User, Phone, Save, CheckCircle2, AlertCircle, ShieldCheck, Camera, Fingerprint, Globe, Bell } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { teamManagementService } from '../../../services/teamManagementService';

export default function ProfileManager() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(`${user?.firstName || ''} ${user?.lastName || ''}`.trim());
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (feedback.message) {
      const timer = setTimeout(() => setFeedback({ message: '', type: '' }), 4000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  if (!user?.id) return null;

  const handleUpdate = async () => {
    setLoading(true);
    try {
      await teamManagementService.updateProfile({ 
        userId: user.id, actorUserId: user.id, name, phone 
      });
      const [firstName, ...rest] = name.trim().split(' ');
      updateUser({ 
        ...user, firstName: firstName || user.firstName, lastName: rest.join(' ') || user.lastName, phoneNumber: phone 
      });
      setFeedback({ message: 'System records synchronized successfully.', type: 'success' });
    } catch (err: any) {
      setFeedback({ message: 'Critical update error. Please contact sys-admin.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const labelStyle = "block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-0.5";
  const inputStyle = "w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-900 transition-all duration-300 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none hover:border-slate-300";

  return (
    <div className="max-w-3xl mx-auto">
      {/* Top Level Navigation Tabs (Professional Context) */}
      <div className="flex items-center gap-8 border-b border-slate-100 mb-8 px-2">
        <button className="pb-4 border-b-2 border-indigo-600 text-sm font-bold text-slate-900 flex items-center gap-2">
            <User size={16} /> Personal Identity
        </button>
        <button className="pb-4 border-b-2 border-transparent text-sm font-medium text-slate-400 hover:text-slate-600 flex items-center gap-2 transition-all">
            <Bell size={16} /> Notifications
        </button>
        <button className="pb-4 border-b-2 border-transparent text-sm font-medium text-slate-400 hover:text-slate-600 flex items-center gap-2 transition-all">
            <Fingerprint size={16} /> Security
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
        <div className="p-8">
          <div className="flex flex-col md:flex-row gap-10">
            
            {/* Left: Avatar Management */}
            <div className="flex flex-col items-center space-y-4">
               <div className="relative group cursor-pointer">
                  <div className="h-28 w-28 rounded-3xl bg-slate-900 flex items-center justify-center text-white text-3xl font-black shadow-2xl transition-transform group-hover:scale-[1.02] active:scale-95 overflow-hidden">
                    {/* Background Pattern */}
                    <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:10px_10px]" />
                    {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-white border border-slate-200 p-2 rounded-xl shadow-lg text-slate-600 group-hover:text-indigo-600 group-hover:border-indigo-100 transition-all">
                    <Camera size={16} />
                  </div>
               </div>
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Public ID: {user.id}</p>
            </div>

            {/* Right: Core Fields */}
            <div className="flex-1 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className={labelStyle}>Institutional Name</label>
                  <input 
                    className={inputStyle} 
                    value={name} 
                    onChange={(e) => setName(e.target.value)}
                    placeholder="E.g. Alexander Pierce"
                  />
                </div>
                <div>
                  <label className={labelStyle}>Verified Mobile</label>
                  <input 
                    className={inputStyle} 
                    value={phone} 
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (000) 000-0000"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                 <div className="flex items-center gap-2">
                    <ShieldCheck className="text-emerald-500" size={16} />
                    <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">Account Integrity</span>
                 </div>
                 <p className="text-xs text-slate-500 leading-relaxed">
                    This profile is currently managed under the **Varsity Athletics Protocol**. Name changes are logged and visible to team captains and university staff.
                 </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="px-8 py-5 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
          <div>
            {feedback.message && (
              <div className={`flex items-center gap-2 text-xs font-bold ${
                feedback.type === 'success' ? 'text-emerald-600' : 'text-rose-600'
              } animate-in slide-in-from-bottom-2`}>
                <div className={`w-1.5 h-1.5 rounded-full ${feedback.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'} animate-pulse`} />
                {feedback.message}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            <button className="text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors">Discard</button>
            <button
              disabled={loading}
              onClick={handleUpdate}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-100 transition-all active:scale-[0.98] flex items-center gap-3 disabled:opacity-50"
            >
              {loading ? 'Synchronizing...' : 'Update Records'}
              {!loading && <Save size={14} strokeWidth={3} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}