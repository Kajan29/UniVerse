import { useState } from 'react';
import { Megaphone, Send, Clock, AlertCircle, MessageSquare, History, User } from 'lucide-react';
import type { TeamAnnouncement } from '../../../types/teamManagement';
import { teamManagementService } from '../../../services/teamManagementService';

interface Props {
  teamId: number;
  userId: number;
  announcements: TeamAnnouncement[];
  onPosted: () => void;
}

export default function Announcement({ teamId, userId, announcements, onPosted }: Props) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePost = async () => {
    if (!message.trim()) {
      setError('Broadcast message cannot be empty.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await teamManagementService.createAnnouncement({ 
        actorUserId: userId, 
        teamId, 
        message: message.trim() 
      });
      setMessage('');
      onPosted();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Transmission failed. Verify connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col h-full">
      {/* Header Section */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
            <Megaphone size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 leading-tight">Team Broadcast</h3>
            <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Official Updates & Alerts</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-400">
          <History size={12} />
          {announcements.length} LOGGED
        </div>
      </div>

      {/* Input Section - "The Composer" */}
      <div className="p-6 border-b border-slate-50 bg-white">
        <div className="relative group">
          <textarea
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 transition-all focus:bg-white focus:ring-4 focus:ring-orange-50 focus:border-orange-500 outline-none min-h-[100px] resize-none"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type an announcement to notify all roster members..."
          />
          <div className="absolute bottom-3 right-3 flex items-center gap-3">
             {error && (
              <span className="text-[11px] font-bold text-rose-500 flex items-center gap-1 animate-in fade-in slide-in-from-right-2">
                <AlertCircle size={14} /> {error}
              </span>
            )}
            <button
              disabled={isSubmitting || !message.trim()}
              onClick={handlePost}
              className="bg-slate-900 text-white px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-orange-600 transition-all active:scale-95 disabled:opacity-30 disabled:hover:bg-slate-900"
            >
              {isSubmitting ? 'SENDING...' : (
                <>
                  <Send size={14} />
                  POST UPDATE
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Feed Section - "The Timeline" */}
      <div className="flex-1 overflow-y-auto max-h-[500px] p-6 bg-slate-50/30">
        <div className="space-y-6">
          {announcements.length > 0 ? (
            announcements.map((a, idx) => (
              <div key={a.id} className="relative pl-8">
                {/* Timeline Line Decorator */}
                {idx !== announcements.length - 1 && (
                  <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100" />
                )}
                
                {/* Timeline Dot */}
                <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center z-10">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                </div>

                <article className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:border-orange-200 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-slate-900 uppercase tracking-tight">
                      <User size={12} className="text-slate-400" />
                      {a.createdByName || 'Team Management'}
                      {a.createdByRole ? ` (${a.createdByRole})` : ''}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
                      <Clock size={12} />
                      {new Date(a.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {a.message}
                  </p>
                </article>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <MessageSquare className="mx-auto text-slate-200 mb-3" size={40} strokeWidth={1.5} />
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Active Broadcasts</p>
              <p className="text-xs text-slate-400 mt-1 font-medium">Updates will appear here as they are posted.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}