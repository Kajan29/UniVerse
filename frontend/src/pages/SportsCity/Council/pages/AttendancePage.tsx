import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { AttendanceItem, CouncilUserItem } from '../../../../services/sportsCouncilService';

const statusClass: Record<string, string> = {
  ON_TIME: 'council-badge council-badge-done',
  LATE: 'council-badge council-badge-pending',
  ABSENT: 'council-badge council-badge-danger',
};

const AttendancePage: React.FC = () => {
  const [users, setUsers] = useState<CouncilUserItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [rows, setRows] = useState<AttendanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const userRows = await sportsCouncilService.getUsers();
        setUsers(userRows);
        if (userRows.length > 0) {
          setSelectedUserId(userRows[0].id);
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load users.');
      }
    };

    loadUsers();
  }, []);

  useEffect(() => {
    const loadAttendance = async () => {
      if (!selectedUserId) return;

      try {
        setLoading(true);
        setRows(await sportsCouncilService.getAttendanceByUser(selectedUserId));
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load attendance.');
      } finally {
        setLoading(false);
      }
    };

    loadAttendance();
  }, [selectedUserId]);

  return (
    <CouncilPageShell
      title="Attendance Tracking"
      description="Capture punctuality in every meeting and automatically map attendance to point outcomes."
    >
      <section className="council-card">
        <h3>Meeting Attendance Register</h3>
        <p>On-time, late, and absent records with instant point impacts.</p>

        <div className="mt-3">
          <select
            value={selectedUserId ?? ''}
            onChange={(event) => setSelectedUserId(Number(event.target.value))}
            className="border border-slate-300 rounded-lg px-3 py-2"
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
        </div>

        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading ? (
          <div className="mt-3">Loading attendance...</div>
        ) : (
          <table className="council-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Date</th>
                <th>Status</th>
                <th>Points Impact</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.userName}</td>
                  <td>{new Date(entry.date).toLocaleDateString()}</td>
                  <td><span className={statusClass[entry.status]}>{entry.status.replace('_', ' ')}</span></td>
                  <td className={entry.pointsImpact >= 0 ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                    {entry.pointsImpact >= 0 ? '+' : ''}{entry.pointsImpact}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default AttendancePage;
