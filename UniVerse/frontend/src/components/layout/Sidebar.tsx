// TODO: Implement Sidebar component
import { Link } from 'react-router-dom';

function Sidebar() {
  const menuItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/students', label: 'Students', icon: '👨‍🎓' },
    { path: '/faculty', label: 'Faculty', icon: '👨‍🏫' },
    { path: '/courses', label: 'Courses', icon: '📚' },
    { path: '/departments', label: 'Departments', icon: '🏛️' },
    { path: '/attendance', label: 'Attendance', icon: '✅' },
    { path: '/grades', label: 'Grades', icon: '📝' },
    { path: '/library', label: 'Library', icon: '📖' },
    { path: '/fees', label: 'Fees', icon: '💰' },
  ];

  return (
    <aside style={{ width: '250px', background: '#f8f9fa', minHeight: '100vh', padding: '20px' }}>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {menuItems.map((item) => (
          <li key={item.path} style={{ marginBottom: '10px' }}>
            <Link
              to={item.path}
              style={{ textDecoration: 'none', color: '#333', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', borderRadius: '4px' }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default Sidebar;
