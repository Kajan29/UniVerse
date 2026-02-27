import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// Club dashboard paths mapping
const clubDashboardPaths: Record<string, { path: string; label: string; icon: string }> = {
  MediaClub: { path: '/media', label: 'Media Club', icon: '📷' },
  SportsClub: { path: '/sports-manage', label: 'Sports Club', icon: '⚽' },
  EventManagement: { path: '/events-manage', label: 'Events Club', icon: '🎉' },
};

interface DashboardLayoutProps {
  children: ReactNode;
}

function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout, isAdmin, getClubMemberships } = useAuth();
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
      ];
    }

    // User - show items based on role and club memberships
    const baseItems = [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      { path: '/profile', label: 'Profile', icon: '👤' },
    ];

    // Add club dashboard links based on user's club memberships
    const clubMemberships = getClubMemberships();
    clubMemberships.forEach(membership => {
      const clubInfo = clubDashboardPaths[membership.clubType];
      if (clubInfo) {
        // Add badge for leadership positions
        const label = membership.isLeadership 
          ? `${clubInfo.label} (${membership.positionDisplayName})`
          : clubInfo.label;
        baseItems.push({ 
          path: clubInfo.path, 
          label, 
          icon: clubInfo.icon 
        });
      }
    });

    baseItems.push({ path: '/settings', label: 'Settings', icon: '⚙️' });
    return baseItems;
  };

  const menuItems = getMenuItems();

  const getUserTypeColor = () => {
    if (isAdmin()) return '#e74c3c';
    if (user?.role === 'MediaClub') return '#3498db';
    if (user?.role === 'SportsClub') return '#27ae60';
    if (user?.role === 'EventManagement') return '#9b59b6';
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
          <div className="sidebar-brand-icon" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', borderRadius: '12px', padding: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '1.5rem' }}>🎓</span>
          </div>
          <span className="sidebar-brand-text" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', fontWeight: 800, letterSpacing: '-0.02em' }}>UniVerse</span>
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
