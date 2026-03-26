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
      title="Council Announcements"
      description="Secretary and President can post updates for teams, council members, or all sports participants."
    >
      <section className="council-card">
        <h3>Announcement Stream</h3>
        <p>All posts clearly show who posted and when.</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span> - {groupedLabel}
        </div>

        {canPost && (
          <div className="mt-4 grid gap-3">
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as 'Teams' | 'Council' | 'All')}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              {audienceOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write announcement"
              className="min-h-24 rounded-lg border border-slate-300 px-3 py-2"
            />
            <button
              onClick={publish}
              className="w-fit rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white"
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
            <article key={item.id} className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{item.audience}</span>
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
