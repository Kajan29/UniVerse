import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { ActivityLogItem } from '../../../../services/sportsCouncilService';

const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const logs = await sportsCouncilService.getActivityLogs(20);
        setNotifications(logs);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load notifications.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <CouncilPageShell
      title="Notifications"
      description="Push operational updates for task assignments, booking approvals, and event changes."
    >
      <section className="council-card">
        <h3>Notification Center</h3>
        <p>Recent system actions used as live notification feed.</p>
        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading ? (
          <div className="mt-3">Loading notifications...</div>
        ) : (
          <table className="council-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Message</th>
                <th>Target User</th>
                <th>Sent At</th>
              </tr>
            </thead>
            <tbody>
              {notifications.map((item) => (
                <tr key={item.id}>
                  <td>{item.action}</td>
                  <td>{item.description}</td>
                  <td>{item.userId ?? '-'}</td>
                  <td>{new Date(item.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default NotificationsPage;
