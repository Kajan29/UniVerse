import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface DashboardLayoutProps {
  children: ReactNode;
}

function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout, isAdmin, isClubLeader } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Build menu items based on user type
  const getMenuItems = () => {
    if (isAdmin()) {
      return [
        { path: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/admin/users', label: 'User Management', icon: '👥' },
        { path: '/students', label: 'Students', icon: '🎓' },
        { path: '/faculty', label: 'Faculty', icon: '👨‍🏫' },
        { path: '/courses', label: 'Courses', icon: '📚' },
        { path: '/departments', label: 'Departments', icon: '🏛️' },
        { path: '/attendance', label: 'Attendance', icon: '✅' },
        { path: '/grades', label: 'Grades', icon: '📝' },
        { path: '/admin/clubs', label: 'Clubs', icon: '🏆' },
        { path: '/library', label: 'Library', icon: '📖' },
        { path: '/fees', label: 'Fees', icon: '💰' },
      ];
    }

    if (user?.userType === 'Faculty') {
      const items = [
        { path: '/faculty/dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/courses', label: 'My Courses', icon: '📚' },
        { path: '/students', label: 'Students', icon: '🎓' },
        { path: '/attendance', label: 'Attendance', icon: '✅' },
        { path: '/grades', label: 'Grades', icon: '📝' },
        { path: '/departments', label: 'Departments', icon: '🏛️' },
        { path: '/library', label: 'Library', icon: '📖' },
      ];
      if (isClubLeader()) {
        items.push({ path: '/admin/clubs', label: 'My Clubs', icon: '🏆' });
      }
      return items;
    }

    // Student
    const items = [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      { path: '/courses', label: 'Courses', icon: '📚' },
      { path: '/attendance', label: 'Attendance', icon: '✅' },
      { path: '/grades', label: 'Grades', icon: '📝' },
      { path: '/departments', label: 'Departments', icon: '🏛️' },
      { path: '/library', label: 'Library', icon: '📖' },
      { path: '/fees', label: 'Fees', icon: '💰' },
    ];
    if (isClubLeader()) {
      items.push({ path: '/admin/clubs', label: 'My Clubs', icon: '🏆' });
    }
    return items;
  };

  const menuItems = getMenuItems();

  const getUserTypeColor = () => {
    if (isAdmin()) return '#e74c3c';
    if (user?.userType === 'Faculty') return '#8e44ad';
    return '#4a90d9';
  };

  const getUserTypeBadge = () => {
    if (isAdmin()) return user?.role === 'superadmin' ? 'Super Admin' : 'Admin';
    return user?.userType || '';
  };

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">🎓</div>
          <span className="sidebar-brand-text">UniVerse</span>
        </div>

        {/* User Card */}
        <div className="sidebar-user-card">
          <div className="sidebar-user-avatar" style={{ background: getUserTypeColor() }}>
            {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.firstName} {user?.lastName}</div>
            <span className="sidebar-user-badge" style={{ background: `${getUserTypeColor()}20`, color: getUserTypeColor() }}>
              {getUserTypeBadge()}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <div className="sidebar-nav-label">MENU</div>
          {menuItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item ${active ? 'active' : ''}`}
              >
                <span className="sidebar-nav-icon">{item.icon}</span>
                <span className="sidebar-nav-text">{item.label}</span>
                {active && <span className="sidebar-nav-indicator" />}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="sidebar-footer">
          <button className="sidebar-logout-btn" onClick={handleLogout}>
            <span>🚪</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="dashboard-main">
        {/* Top bar */}
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <h2 className="topbar-title">
              {menuItems.find((item) => item.path === location.pathname)?.label || 'UniVerse'}
            </h2>
          </div>
          <div className="topbar-right">
            <div className="topbar-user">
              <span className="topbar-greeting">
                Hello, <strong>{user?.firstName}</strong>
              </span>
              <div className="topbar-avatar" style={{ background: getUserTypeColor() }}>
                {user?.firstName?.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        {/* Content area */}
        <main className="dashboard-content">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
