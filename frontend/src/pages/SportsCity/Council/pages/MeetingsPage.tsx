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
      title=""
      description=""
    >
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-sm">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">Sports Council</p>
            <p className="text-xs text-slate-400 font-medium leading-tight">University Portal</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-blue-500" />
          <span className="text-xs font-semibold text-blue-700 capitalize">{role}</span>
        </div>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Meeting Schedule</h1>
        <p className="mt-1 text-sm text-slate-500">Plan and track council meetings with role-based schedule management.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-xl font-bold text-slate-900">Meeting Planner</h3>
        <p className="mt-1 text-sm text-slate-500">Secretary and President can schedule meetings and circulate agenda items.</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span>
          {canManage ? ' - Schedule management enabled.' : ' - View-only schedule access.'}
        </div>

        {canManage && (
          <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting title"
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <textarea
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="Agenda"
              className="min-h-24 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              onClick={addMeeting}
              className="w-fit rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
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
