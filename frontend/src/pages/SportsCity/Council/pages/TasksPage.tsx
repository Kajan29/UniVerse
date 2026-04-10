import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { hasCouncilPermission, resolveCouncilRole } from '../roleAccess';
import sportsCouncilService, { CouncilTask, CouncilUserItem } from '../../../../services/sportsCouncilService';
import { Skeleton } from '../../../../components/ui/skeleton';

const statusClass: Record<string, string> = {
  Pending: 'council-badge council-badge-pending',
  'In Progress': 'council-badge council-badge-progress',
  Completed: 'council-badge council-badge-done',
};

const TasksPage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
  const canAssign = hasCouncilPermission(role, 'tasks:assign') && role === 'President';
  const [tasks, setTasks] = useState<CouncilTask[]>([]);
  const [members, setMembers] = useState<CouncilUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState<number | null>(null);
  const [deadline, setDeadline] = useState('');

  const loadTasks = async () => {
    try {
      setLoading(true);
      const rows = await sportsCouncilService.getTasks();
      setTasks(rows);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        await loadTasks();
        if (canAssign) {
          const users = await sportsCouncilService.getUsers();
          setMembers(users);
          if (users.length > 0) {
            setAssignedTo(users[0].id);
          }
        }
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load tasks.');
      }
    };

    load();
  }, [canAssign]);

  const handleCreateTask = async () => {
    if (!canAssign || !assignedTo || !title.trim() || !deadline) return;

    try {
      setSubmitting(true);
      await sportsCouncilService.createTask({
        title: title.trim(),
        description: description.trim() || undefined,
        assignedTo,
        deadline: new Date(deadline).toISOString(),
      });

      setTitle('');
      setDescription('');
      setDeadline('');
      await loadTasks();
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CouncilPageShell
      title="Task Board"
      description="President can create and assign tasks. Assigned members can track current commitments."
    >
      <section className="council-card">
        <h3>Committee Task Board</h3>
        <p>Track work by ownership and deadline so operations do not stall before events.</p>
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span>
          {canAssign ? ' - You can create and assign tasks.' : ' - View-only task tracking.'}
        </div>

        {canAssign && (
          <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 p-3 md:grid-cols-2">
            <input
              type="text"
              placeholder="Task title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2"
            />
            <select
              value={assignedTo ?? ''}
              onChange={(e) => setAssignedTo(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              {members.map((member) => (
                <option key={member.id} value={member.id}>{member.name} ({member.role})</option>
              ))}
            </select>
            <textarea
              placeholder="Task description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-24 rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
            />
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2"
            />
            <button
              onClick={handleCreateTask}
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        )}

        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading ? (
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-4 gap-3 pb-2 border-b border-slate-200">
              {['Task', 'Assignee', 'Deadline', 'Status'].map((h) => (
                <Skeleton key={h} className="h-3 w-16" />
              ))}
            </div>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="grid grid-cols-4 gap-3 py-2.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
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
