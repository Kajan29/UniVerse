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
      title="Sports Setup"
      description="President can add new sports categories while all council roles can view configured sports."
    >
      <section className="council-card">
        <h3>Sports Registry</h3>
        <p>Central list of sports available for booking and event planning.</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span>
          {canCreate ? ' - New sport creation enabled.' : ' - View-only sports list.'}
        </div>

        {canCreate && (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sport name"
              className="rounded-lg border border-slate-300 px-3 py-2"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="Indoor">Indoor</option>
              <option value="Outdoor">Outdoor</option>
              <option value="Hybrid">Hybrid</option>
            </select>
            <button
              onClick={createSport}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white"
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
