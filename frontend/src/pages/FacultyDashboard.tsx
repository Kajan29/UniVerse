import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

function FacultyDashboard() {
  const { user, isClubLeader } = useAuth();

  const quickLinks = [
    { path: '/courses', icon: '📚', label: 'My Courses', desc: 'Manage your courses', color: '#4a90d9' },
    { path: '/students', icon: '🎓', label: 'Students', desc: 'View student records', color: '#27ae60' },
    { path: '/attendance', icon: '✅', label: 'Attendance', desc: 'Mark & review attendance', color: '#8e44ad' },
    { path: '/grades', icon: '📝', label: 'Grades', desc: 'Enter & manage grades', color: '#e67e22' },
    { path: '/departments', icon: '🏛️', label: 'Departments', desc: 'View department info', color: '#2c3e50' },
    { path: '/library', icon: '📖', label: 'Library', desc: 'Browse library catalog', color: '#e74c3c' },
  ];

  if (isClubLeader()) {
    quickLinks.push({ path: '/admin/clubs', icon: '🏆', label: 'My Clubs', desc: 'Manage club activities', color: '#f39c12' });
  }

  return (
    <div className="dashboard-page">
      {/* Welcome Banner */}
      <div className="welcome-banner" style={{ background: 'linear-gradient(135deg, #8e44ad 0%, #3498db 100%)' }}>
        <div className="welcome-content">
          <h1 className="welcome-title">
            Welcome, Prof. {user?.lastName}! 👋
          </h1>
          <p className="welcome-subtitle">
            Manage your courses, students, and academic activities.
          </p>
        </div>
        <div className="welcome-illustration">👨‍🏫</div>
      </div>

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#4a90d920', color: '#4a90d9' }}>📚</div>
          <div className="stat-info">
            <div className="stat-value">—</div>
            <div className="stat-label">Active Courses</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#27ae6020', color: '#27ae60' }}>🎓</div>
          <div className="stat-info">
            <div className="stat-value">—</div>
            <div className="stat-label">Total Students</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#8e44ad20', color: '#8e44ad' }}>✅</div>
          <div className="stat-info">
            <div className="stat-value">—</div>
            <div className="stat-label">Classes Today</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#e67e2220', color: '#e67e22' }}>📝</div>
          <div className="stat-info">
            <div className="stat-value">—</div>
            <div className="stat-label">Pending Grades</div>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <h2 className="section-title">Quick Access</h2>
      <div className="quick-links-grid">
        {quickLinks.map((link) => (
          <Link key={link.path} to={link.path} className="quick-link-card">
            <div className="quick-link-icon" style={{ background: `${link.color}15`, color: link.color }}>
              {link.icon}
            </div>
            <div className="quick-link-info">
              <h3 className="quick-link-title">{link.label}</h3>
              <p className="quick-link-desc">{link.desc}</p>
            </div>
            <span className="quick-link-arrow">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default FacultyDashboard;
