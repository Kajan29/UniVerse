import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import type { DashboardStats, ActivityLog } from '../types/user';

function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, logsData] = await Promise.all([
        adminService.getDashboard(),
        adminService.getActivityLogs(20),
      ]);
      setStats(statsData);
      setLogs(logsData);
    } catch (err) {
      console.error('Failed to load dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="container"><p>Loading dashboard...</p></div>;
  }

  return (
    <div className="container" style={{ padding: '24px' }}>
      <h1 style={{ marginBottom: '8px' }}>Admin Dashboard</h1>
      <p style={{ color: '#666', marginBottom: '24px' }}>Welcome, {user?.firstName}! Here's your system overview.</p>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <StatCard icon="👨‍🎓" label="Total Students" value={stats?.totalStudents ?? 0} color="#4a90d9" />
        <StatCard icon="✅" label="Active Students" value={stats?.activeStudents ?? 0} color="#27ae60" />
        <StatCard icon="👨‍🏫" label="Faculty" value={stats?.totalFaculty ?? 0} color="#8e44ad" />
        <StatCard icon="👑" label="Admins" value={stats?.totalAdmins ?? 0} color="#e74c3c" />
        <StatCard icon="🏆" label="Clubs" value={stats?.totalClubs ?? 0} color="#f39c12" />
      </div>

      {/* Club Stats */}
      {stats?.clubStats && stats.clubStats.length > 0 && (
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ marginBottom: '12px' }}>Club Overview</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            {stats.clubStats.map((club) => (
              <div key={club.clubName} className="card" style={{ padding: '16px' }}>
                <h4>{club.clubName}</h4>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#4a90d9' }}>{club.memberCount}</p>
                <p style={{ color: '#666', fontSize: '14px' }}>members</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ marginBottom: '12px' }}>Quick Actions</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <a href="/admin/users" className="card" style={{ padding: '16px 24px', textDecoration: 'none', color: '#333', cursor: 'pointer' }}>
            👥 Manage Users
          </a>
          <a href="/admin/clubs" className="card" style={{ padding: '16px 24px', textDecoration: 'none', color: '#333', cursor: 'pointer' }}>
            🏆 Manage Clubs
          </a>
          <a href="/admin/users" className="card" style={{ padding: '16px 24px', textDecoration: 'none', color: '#333', cursor: 'pointer' }}>
            📤 Bulk Import
          </a>
        </div>
      </div>

      {/* Activity Log */}
      <div>
        <h2 style={{ marginBottom: '12px' }}>Recent Activity</h2>
        <div style={{ background: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8f9fa', textAlign: 'left' }}>
                <th style={{ padding: '12px' }}>Action</th>
                <th style={{ padding: '12px' }}>Entity</th>
                <th style={{ padding: '12px' }}>Details</th>
                <th style={{ padding: '12px' }}>Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} style={{ borderTop: '1px solid #eee' }}>
                  <td style={{ padding: '12px' }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold',
                      background: log.action.includes('Created') ? '#d4edda' : log.action.includes('Deleted') ? '#f8d7da' : '#fff3cd',
                      color: log.action.includes('Created') ? '#155724' : log.action.includes('Deleted') ? '#721c24' : '#856404'
                    }}>
                      {log.action}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>{log.entityType}</td>
                  <td style={{ padding: '12px', color: '#666', fontSize: '14px' }}>{log.details || '—'}</td>
                  <td style={{ padding: '12px', color: '#888', fontSize: '13px' }}>
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#888' }}>No activity yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: number; color: string }) {
  return (
    <div className="card" style={{ padding: '20px', borderLeft: `4px solid ${color}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '28px' }}>{icon}</span>
        <div>
          <p style={{ fontSize: '28px', fontWeight: 'bold', color, margin: 0 }}>{value}</p>
          <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>{label}</p>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
