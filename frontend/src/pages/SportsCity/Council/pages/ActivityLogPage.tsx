import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { ActivityLogItem } from '../../../../services/sportsCouncilService';

const ActivityLogPage: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setLogs(await sportsCouncilService.getActivityLogs(150));
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load activity log.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <CouncilPageShell
      title="Activity Log"
      description="Critical audit log of points edits, task updates, and booking approval actions with user and reason context."
    >
      <section className="council-card">
        <h3>Council Action Timeline</h3>
        <p>Every critical action includes actor, reason, timestamp, and module source.</p>
        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading ? (
          <div className="mt-3">Loading activity log...</div>
        ) : (
          <table className="council-table">
            <thead>
              <tr>
                <th>UserId</th>
                <th>Action</th>
                <th>Description</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.userId ?? '-'}</td>
                  <td>{log.action}</td>
                  <td>{log.description}</td>
                  <td>{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default ActivityLogPage;
