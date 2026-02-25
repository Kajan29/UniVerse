import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import type { DashboardStats, ActivityLog } from '../types/user';

function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [statsData, logsData] = await Promise.all([
        adminService.getDashboard(),
        adminService.getActivityLogs(10),
      ]);
      setStats(statsData);
      setActivities(logsData);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-100">
        <aside className="w-64 bg-gradient-to-b from-slate-900 to-slate-800 fixed left-0 top-0 bottom-0">
          <div className="p-6 border-b border-white/10 flex items-center gap-3">
            <span className="text-2xl">🎓</span>
            <span className="text-xl font-bold text-white">UniVerse</span>
          </div>
        </aside>
        <main className="flex-1 ml-64 flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-gray-200 border-t-indigo-500 rounded-full animate-spin mx-auto"></div>
            <p className="mt-4 text-gray-500">Loading dashboard...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gradient-to-b from-slate-900 to-slate-800 fixed left-0 top-0 bottom-0 flex flex-col z-50">
        <div className="p-6 border-b border-white/10 flex items-center gap-3">
          <span className="text-2xl">🎓</span>
          <span className="text-xl font-bold text-white tracking-tight">UniVerse</span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <Link to="/admin" className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30">
            <span>📊</span>
            <span className="font-medium">Dashboard</span>
          </Link>
          <Link to="/admin/users" className="flex items-center gap-3 px-4 py-3 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors">
            <span>👥</span>
            <span className="font-medium">User Management</span>
          </Link>
          <Link to="/admin/settings" className="flex items-center gap-3 px-4 py-3 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors">
            <span>⚙️</span>
            <span className="font-medium">Settings</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
              {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
            </div>
            <div>
              <div className="text-white font-semibold text-sm">{user?.firstName} {user?.lastName}</div>
              <div className="text-white/50 text-xs capitalize">{user?.role}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-3 bg-red-500/15 border border-red-500/30 rounded-lg text-red-400 font-medium hover:bg-red-500/25 transition-colors"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome back, {user?.firstName}!</p>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-14 h-14 rounded-xl bg-indigo-100 flex items-center justify-center text-2xl mb-3">👥</div>
            <div className="text-3xl font-bold text-slate-900">{stats?.totalUsers || 0}</div>
            <div className="text-sm text-gray-500 mt-1">Total Users</div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-14 h-14 rounded-xl bg-green-100 flex items-center justify-center text-2xl mb-3">🎓</div>
            <div className="text-3xl font-bold text-slate-900">{stats?.normalStudentCount || 0}</div>
            <div className="text-sm text-gray-500 mt-1">Normal Students</div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-14 h-14 rounded-xl bg-blue-100 flex items-center justify-center text-2xl mb-3">📸</div>
            <div className="text-3xl font-bold text-slate-900">{stats?.mediaClubCount || 0}</div>
            <div className="text-sm text-gray-500 mt-1">Media Club</div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-14 h-14 rounded-xl bg-orange-100 flex items-center justify-center text-2xl mb-3">⚽</div>
            <div className="text-3xl font-bold text-slate-900">{stats?.sportsClubCount || 0}</div>
            <div className="text-sm text-gray-500 mt-1">Sports Club</div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-14 h-14 rounded-xl bg-purple-100 flex items-center justify-center text-2xl mb-3">🎉</div>
            <div className="text-3xl font-bold text-slate-900">{stats?.eventManagementCount || 0}</div>
            <div className="text-sm text-gray-500 mt-1">Event Mgmt</div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-14 h-14 rounded-xl bg-red-100 flex items-center justify-center text-2xl mb-3">🛡️</div>
            <div className="text-3xl font-bold text-slate-900">{stats?.totalAdmins || 0}</div>
            <div className="text-sm text-gray-500 mt-1">Admins</div>
          </div>
        </div>

        {/* Quick Actions */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link
              to="/admin/users"
              className="bg-white rounded-xl p-5 flex items-center gap-4 shadow-sm border-2 border-transparent hover:border-indigo-500 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-xl">👤</div>
              <div>
                <h3 className="font-semibold text-slate-900">Manage Users</h3>
                <p className="text-sm text-gray-500">Create and manage user accounts</p>
              </div>
            </Link>

            <Link
              to="/admin/users"
              className="bg-white rounded-xl p-5 flex items-center gap-4 shadow-sm border-2 border-transparent hover:border-indigo-500 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-xl">➕</div>
              <div>
                <h3 className="font-semibold text-slate-900">Create User</h3>
                <p className="text-sm text-gray-500">Add new user to the system</p>
              </div>
            </Link>

            <Link
              to="/admin/settings"
              className="bg-white rounded-xl p-5 flex items-center gap-4 shadow-sm border-2 border-transparent hover:border-indigo-500 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-xl">⚙️</div>
              <div>
                <h3 className="font-semibold text-slate-900">Settings</h3>
                <p className="text-sm text-gray-500">Configure system settings</p>
              </div>
            </Link>
          </div>
        </section>

        {/* Recent Activity */}
        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Activity</h2>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Entity</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Details</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {activities.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-gray-400">No recent activity</td>
                  </tr>
                ) : (
                  activities.map((activity) => (
                    <tr key={activity.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                          activity.action.includes('Create') ? 'bg-green-100 text-green-700' :
                          activity.action.includes('Update') ? 'bg-amber-100 text-amber-700' :
                          activity.action.includes('Delete') ? 'bg-red-100 text-red-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {activity.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{activity.entityType}</td>
                      <td className="px-4 py-3 text-sm text-gray-500 max-w-xs truncate">{activity.details}</td>
                      <td className="px-4 py-3 text-sm text-gray-400 whitespace-nowrap">
                        {new Date(activity.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
