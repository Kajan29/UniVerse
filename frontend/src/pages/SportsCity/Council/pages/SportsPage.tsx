import React, { useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { hasCouncilPermission, resolveCouncilRole } from '../roleAccess';

interface SportItem {
  id: number;
  name: string;
  category: string;
  createdAt: string;
}

const STORAGE_KEY = 'sportsCouncilSports';

const readSports = (): SportItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const SportsPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
  const canCreate = hasCouncilPermission(role, 'sports:create');

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Indoor');
  const [items, setItems] = useState<SportItem[]>(() => readSports());

  const createSport = () => {
    if (!name.trim()) return;

    const entry: SportItem = {
      id: Date.now(),
      name: name.trim(),
      category,
      createdAt: new Date().toISOString(),
    };

    const updated = [entry, ...items];
    setItems(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setName('');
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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Sports Setup</h1>
        <p className="mt-1 text-sm text-slate-500">President can add new sports categories while all council roles can view configured sports.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-xl font-bold text-slate-900">Sports Registry</h3>
        <p className="mt-1 text-sm text-slate-500">Central list of sports available for booking and event planning.</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span>
          {canCreate ? ' - New sport creation enabled.' : ' - View-only sports list.'}
        </div>

        {canCreate && (
          <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-3 md:grid-cols-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sport name"
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="Indoor">Indoor</option>
              <option value="Outdoor">Outdoor</option>
              <option value="Hybrid">Hybrid</option>
            </select>
            <button
              onClick={createSport}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Add Sport
            </button>
          </div>
        )}

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {items.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 md:col-span-2">
              No sports configured yet.
            </div>
          )}

          {items.map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-200 p-3">
              <h4 className="font-bold text-slate-800">{item.name}</h4>
              <p className="text-sm text-slate-600 mt-1">Category: {item.category}</p>
              <p className="text-xs text-slate-500 mt-2">Created {new Date(item.createdAt).toLocaleString()}</p>
            </article>
          ))}
        </div>
      </section>
    </CouncilPageShell>
  );
};

export default SportsPage;
