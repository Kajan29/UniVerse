import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { CouncilTask } from '../../../../services/sportsCouncilService';

const statusClass: Record<string, string> = {
  Pending: 'council-badge council-badge-pending',
  'In Progress': 'council-badge council-badge-progress',
  Completed: 'council-badge council-badge-done',
};

const TasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<CouncilTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setTasks(await sportsCouncilService.getTasks());
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load tasks.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <CouncilPageShell
      title="Task Management"
      description="Create role-specific tasks, assign deadlines, and tie completion directly to points rewards."
    >
      <section className="council-card">
        <h3>Committee Task Board</h3>
        <p>Track tasks by ownership and progress so nothing gets stuck before event days.</p>
        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading ? (
          <div className="mt-3">Loading tasks...</div>
        ) : (
          <table className="council-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Assignee</th>
                <th>Deadline</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td>{task.title}</td>
                  <td>{task.assignedToName}</td>
                  <td>{new Date(task.deadline).toLocaleDateString()}</td>
                  <td><span className={statusClass[task.status]}>{task.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default TasksPage;
