import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

function Dashboard() {
  const { user } = useAuth();

  const quickLinks = [
    { path: '/courses', icon: '📚', label: 'My Courses', desc: 'View enrolled courses', color: '#4a90d9' },
    { path: '/attendance', icon: '✅', label: 'Attendance', desc: 'Check attendance records', color: '#27ae60' },
    { path: '/grades', icon: '📝', label: 'Grades', desc: 'View grades & GPA', color: '#8e44ad' },
    { path: '/library', icon: '📖', label: 'Library', desc: 'Browse & borrow books', color: '#e67e22' },
    { path: '/fees', icon: '💰', label: 'Fees', desc: 'Check fee status', color: '#e74c3c' },
    { path: '/departments', icon: '🏛️', label: 'Departments', desc: 'Explore departments', color: '#2c3e50' },
  ];

  return (
    <div className="dashboard-page">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-content">
          <h1 className="welcome-title">
            Welcome back, {user?.firstName}! 👋
          </h1>
          <p className="welcome-subtitle">
            Here's your student portal overview. Stay on top of your academics.
          </p>
        </div>
        <div className="welcome-illustration">🎓</div>
      </div>

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#4a90d920', color: '#4a90d9' }}>📚</div>
          <div className="stat-info">
            <div className="stat-value">—</div>
            <div className="stat-label">Enrolled Courses</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#27ae6020', color: '#27ae60' }}>✅</div>
          <div className="stat-info">
            <div className="stat-value">—</div>
            <div className="stat-label">Attendance Rate</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#8e44ad20', color: '#8e44ad' }}>📝</div>
          <div className="stat-info">
            <div className="stat-value">—</div>
            <div className="stat-label">Current GPA</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#e74c3c20', color: '#e74c3c' }}>💰</div>
          <div className="stat-info">
            <div className="stat-value">—</div>
            <div className="stat-label">Pending Fees</div>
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

export default Dashboard;
