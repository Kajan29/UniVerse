import React, { useMemo, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { hasCouncilPermission, resolveCouncilRole } from '../roleAccess';

interface AnnouncementItem {
  id: number;
  message: string;
  audience: 'Teams' | 'Council' | 'All';
  postedBy: string;
  postedAt: string;
}

const STORAGE_KEY = 'sportsCouncilAnnouncements';

const getSavedAnnouncements = (): AnnouncementItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const AnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
  const canPost = hasCouncilPermission(role, 'announcements:post');
  const audienceOptions: Array<'Teams' | 'Council' | 'All'> = role === 'President'
    ? ['Council']
    : ['Teams', 'Council', 'All'];

  const [audience, setAudience] = useState<'Teams' | 'Council' | 'All'>('Council');
  const [message, setMessage] = useState('');
  const [items, setItems] = useState<AnnouncementItem[]>(() => getSavedAnnouncements());

  const postedBy = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email || 'Unknown';

  const publish = () => {
    const clean = message.trim();
    if (!clean) return;

    const nextItem: AnnouncementItem = {
      id: Date.now(),
      message: clean,
      audience,
      postedBy,
      postedAt: new Date().toISOString(),
    };

    const updated = [nextItem, ...items];
    setItems(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setMessage('');
  };

  const groupedLabel = useMemo(() => {
    if (!canPost) return 'View-only stream';
    return 'Posting enabled';
  }, [canPost]);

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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Council Announcements</h1>
        <p className="mt-1 text-sm text-slate-500">Secretary and President can post updates for teams, council members, or all sports participants.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-xl font-bold text-slate-900">Announcement Stream</h3>
        <p className="mt-1 text-sm text-slate-500">All posts clearly show who posted and when.</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span> - {groupedLabel}
        </div>

        {canPost && (
          <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as 'Teams' | 'Council' | 'All')}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {audienceOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write announcement"
              className="min-h-24 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              onClick={publish}
              className="w-fit rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Post Announcement
            </button>
          </div>
        )}

        <div className="mt-5 space-y-3">
          {items.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
              No announcements yet.
            </div>
          )}
          {items.map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{item.audience}</span>
                <span className="text-xs text-slate-500">{new Date(item.postedAt).toLocaleString()}</span>
              </div>
              <p className="mt-2 text-sm text-slate-700">{item.message}</p>
              <p className="mt-2 text-xs text-slate-500">
                Posted by <span className="font-semibold text-slate-700">{item.postedBy}</span>
              </p>
            </article>
          ))}
        </div>
      </section>
    </CouncilPageShell>
  );
};

export default AnnouncementsPage;
