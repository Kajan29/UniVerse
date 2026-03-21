import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import sportsCouncilService, { LeaderboardItem, PointsLogItem, UserPointsResponse } from '../../../../services/sportsCouncilService';

const PointsPage: React.FC = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [points, setPoints] = useState<UserPointsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      try {
        setLoading(true);
        const [leaderboardRows, userPoints] = await Promise.all([
          sportsCouncilService.getLeaderboard(),
          sportsCouncilService.getPointsByUser(user.id),
        ]);

        setLeaderboard(leaderboardRows);
        setPoints(userPoints);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load points data.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user?.id]);

  return (
    <CouncilPageShell
      title="Points and Performance"
      description="Manage points from tasks, attendance, performance, and violations with full history and leaderboard visibility."
    >
      <div className="council-grid council-grid-2">
        <section className="council-card">
          <h3>Points Log</h3>
          <p>Critical audit trail of all point additions and deductions.</p>
          {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
          {loading ? (
            <div className="mt-3">Loading points logs...</div>
          ) : (
            <table className="council-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Reason</th>
                  <th>Change</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {(points?.logs || []).map((entry: PointsLogItem) => (
                  <tr key={entry.id}>
                    <td>{entry.userName}</td>
                    <td>{entry.reason}</td>
                    <td className={entry.points > 0 ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>{entry.points > 0 ? '+' : ''}{entry.points}</td>
                    <td>{new Date(entry.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="council-card">
          <h3>Leaderboard</h3>
          <p>Top-ranked members by current performance points.</p>
          {loading ? (
            <div className="mt-3">Loading leaderboard...</div>
          ) : (
            <ul className="mt-3 space-y-3">
              {leaderboard.map((row, index) => (
                <li key={row.userId} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                  <div>
                    <p className="font-bold text-slate-800">#{index + 1} {row.name}</p>
                    <p className="text-sm text-slate-500">{row.role}</p>
                  </div>
                  <span className="font-black text-xl text-blue-700">{row.points}</span>
                </li>
              ))}
            </ul>
          )}
          {points && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 mt-4 text-sm text-amber-800">
              Your total points: <span className="font-bold">{points.totalPoints}</span>
            </div>
          )}
        </section>
      </div>
    </CouncilPageShell>
  );
};

export default PointsPage;
