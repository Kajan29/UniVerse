import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function Sidebar() {
  const { isAdmin, isClubLeader, user } = useAuth();
  const location = useLocation();

  const commonItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/courses', label: 'Courses', icon: '📚' },
    { path: '/departments', label: 'Departments', icon: '🏛️' },
    { path: '/library', label: 'Library', icon: '📖' },
  ];

  const studentItems = [
    { path: '/attendance', label: 'Attendance', icon: '✅' },
    { path: '/grades', label: 'Grades', icon: '📝' },
    { path: '/fees', label: 'Fees', icon: '💰' },
  ];

  const adminItems = [
    { path: '/admin/dashboard', label: 'Admin Dashboard', icon: '🛡️' },
    { path: '/admin/users', label: 'User Management', icon: '👥' },
    { path: '/admin/clubs', label: 'Club Management', icon: '🏅' },
    { path: '/students', label: 'Students', icon: '👨‍🎓' },
    { path: '/faculty', label: 'Faculty', icon: '👨‍🏫' },
  ];

  const clubLeaderItems = isClubLeader()
    ? [{ path: '/admin/clubs', label: 'My Clubs', icon: '🏅' }]
    : [];

  let menuItems = [...commonItems];

  if (isAdmin()) {
    menuItems = [...adminItems, ...commonItems, ...studentItems];
  } else if (user?.userType === 'Faculty') {
    menuItems = [
      ...commonItems,
      { path: '/students', label: 'Students', icon: '👨‍🎓' },
      { path: '/attendance', label: 'Attendance', icon: '✅' },
      { path: '/grades', label: 'Grades', icon: '📝' },
      ...clubLeaderItems,
    ];
  } else {
    // Student
    menuItems = [...commonItems, ...studentItems, ...clubLeaderItems];
  }

  return (
    <aside style={{ width: '250px', background: '#f8f9fa', minHeight: '100vh', padding: '20px' }}>
      {/* User info */}
      <div style={{ marginBottom: '20px', padding: '12px', background: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{user?.firstName} {user?.lastName}</div>
        <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>{user?.userType}{isAdmin() ? ' • Admin' : ''}</div>
        {user?.clubRoles && user.clubRoles.length > 0 && (
          <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {user.clubRoles.map((cr, i) => {
              const [club, pos] = cr.split(':');
              return (
                <span key={i} style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '8px', background: '#e9ecef', color: '#555' }}>
                  {club}: {pos.replace('_', ' ')}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {menuItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <li key={item.path} style={{ marginBottom: '4px' }}>
              <Link
                to={item.path}
                style={{
                  textDecoration: 'none',
                  color: active ? '#4a90d9' : '#333',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px',
                  borderRadius: '6px',
                  background: active ? '#e8f0fe' : 'transparent',
                  fontWeight: active ? 600 : 400,
                  transition: 'background 0.15s',
                }}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

export default Sidebar;
