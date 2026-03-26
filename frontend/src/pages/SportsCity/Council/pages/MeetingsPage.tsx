import React, { useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { hasCouncilPermission, resolveCouncilRole } from '../roleAccess';

interface MeetingItem {
  id: number;
  title: string;
  date: string;
  agenda: string;
}

const STORAGE_KEY = 'sportsCouncilMeetings';

const readMeetings = (): MeetingItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const MeetingsPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
  const canManage = hasCouncilPermission(role, 'meetings:manage');

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [agenda, setAgenda] = useState('');
  const [meetings, setMeetings] = useState<MeetingItem[]>(() => readMeetings());

  const addMeeting = () => {
    if (!title.trim() || !date.trim()) return;

    const entry: MeetingItem = {
      id: Date.now(),
      title: title.trim(),
      date,
      agenda: agenda.trim(),
    };

    const updated = [entry, ...meetings];
    setMeetings(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setTitle('');
    setDate('');
    setAgenda('');
  };

  return (
    <CouncilPageShell
      title="Meeting Schedule"
      description="Plan and track council meetings with role-based schedule management."
    >
      <section className="council-card">
        <h3>Meeting Planner</h3>
        <p>Secretary and President can schedule meetings and circulate agenda items.</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span>
          {canManage ? ' - Schedule management enabled.' : ' - View-only schedule access.'}
        </div>

        {canManage && (
          <div className="mt-4 grid gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting title"
              className="rounded-lg border border-slate-300 px-3 py-2"
            />
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2"
            />
            <textarea
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="Agenda"
              className="min-h-24 rounded-lg border border-slate-300 px-3 py-2"
            />
            <button
              onClick={addMeeting}
              className="w-fit rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white"
            >
              Save Meeting
            </button>
          </div>
        )}

        <div className="mt-5 space-y-3">
          {meetings.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
              No meetings scheduled.
            </div>
          )}

          {meetings.map((meeting) => (
            <article key={meeting.id} className="rounded-xl border border-slate-200 p-3">
              <h4 className="font-bold text-slate-800">{meeting.title}</h4>
              <p className="text-sm text-slate-600 mt-1">{new Date(meeting.date).toLocaleString()}</p>
              <p className="text-sm text-slate-700 mt-2">{meeting.agenda || 'Agenda will be updated soon.'}</p>
            </article>
          ))}
        </div>
      </section>
    </CouncilPageShell>
  );
};

export default MeetingsPage;
