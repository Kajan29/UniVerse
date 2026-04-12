import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { hasCouncilPermission, resolveCouncilRole } from '../roleAccess';
import sportsCouncilService, { CouncilTask, CouncilUserItem } from '../../../../services/sportsCouncilService';
import { Skeleton } from '../../../../components/ui/skeleton';

const statusClass: Record<string, string> = {
  Pending: 'inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700',
  'In Progress': 'inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700',
  Completed: 'inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700',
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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Task Board</h1>
        <p className="mt-1 text-sm text-slate-500">President can create and assign tasks. Assigned members can track current commitments.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm p-5">
        <h3 className="text-xl font-bold text-slate-900">Committee Task Board</h3>
        <p className="mt-1 text-sm text-slate-500">Track work by ownership and deadline so operations do not stall before events.</p>
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Active role: <span className="font-bold">{role}</span>
          {canAssign ? ' - You can create and assign tasks.' : ' - View-only task tracking.'}
        </div>

        {canAssign && (
          <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-3 md:grid-cols-2">
            <input
              type="text"
              placeholder="Task title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <select
              value={assignedTo ?? ''}
              onChange={(e) => setAssignedTo(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {members.map((member) => (
                <option key={member.id} value={member.id}>{member.name} ({member.role})</option>
              ))}
            </select>
            <textarea
              placeholder="Task description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-24 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 md:col-span-2 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              onClick={handleCreateTask}
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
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
          <div className="overflow-x-auto mt-3 rounded-xl border border-slate-200">
            <table className="min-w-full text-sm bg-white">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Task</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Assignee</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Deadline</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {tasks.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-16 text-center">
                      <p className="text-sm font-bold text-slate-700">No tasks available</p>
                      <p className="mt-1 text-xs text-slate-400">Create a new task or check back later.</p>
                    </td>
                  </tr>
                )}
                {tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-800">{task.title}</td>
                    <td className="px-4 py-3 text-slate-700">{task.assignedToName}</td>
                    <td className="px-4 py-3 text-slate-700">{new Date(task.deadline).toLocaleDateString()}</td>
                    <td className="px-4 py-3"><span className={statusClass[task.status]}>{task.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default TasksPage;
