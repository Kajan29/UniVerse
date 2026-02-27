import { useAuth } from '../context/AuthContext';
import { Link, useNavigate, Navigate } from 'react-router-dom';

const roleDescriptions: Record<string, string> = {
  NormalStudent: "Here's your student portal overview.",
  MediaClub: 'Media Club Dashboard - Manage media content and events.',
  SportsClub: 'Sports Club Dashboard - Manage sports activities.',
  EventManagement: 'Event Management Dashboard - Organize and manage events.',
};

const roleColors: Record<string, string> = {
  NormalStudent: 'bg-green-100 text-green-700',
  MediaClub: 'bg-blue-100 text-blue-700',
  SportsClub: 'bg-orange-100 text-orange-700',
  EventManagement: 'bg-purple-100 text-purple-700',
};

function Dashboard() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Redirect admin users to admin dashboard
  if (isAdmin()) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const quickLinks = [
    { path: '/profile', icon: '👤', label: 'My Profile', desc: 'View and edit your profile' },
    { path: '/settings', icon: '⚙️', label: 'Settings', desc: 'Manage account settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 to-slate-800 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎓</span>
            <span className="text-xl font-extrabold tracking-tight" style={{ background: 'linear-gradient(135deg, #ffffff 0%, #c4b5fd 50%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>UniVerse</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-white font-medium">{user?.firstName} {user?.lastName}</div>
              <div className="text-white/60 text-sm">{user?.role}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
              {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/15 border border-red-500/30 rounded-lg text-red-400 font-medium hover:bg-red-500/25 transition-colors"
            >
              🚪 <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-8 text-white mb-8 shadow-lg shadow-indigo-500/20">
          <h1 className="text-3xl font-bold mb-2">
            Welcome back, {user?.firstName}! 👋
          </h1>
          <p className="text-white/80 text-lg">
            {roleDescriptions[user?.role || ''] || 'Your personal dashboard'}
          </p>
        </div>

        {/* User Info Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm mb-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Your Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="text-sm text-gray-500 mb-1">Email</div>
              <div className="font-medium text-slate-900 truncate">{user?.email}</div>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="text-sm text-gray-500 mb-1">Username</div>
              <div className="font-medium text-slate-900">{user?.username || '—'}</div>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="text-sm text-gray-500 mb-1">Role</div>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${roleColors[user?.role || ''] || 'bg-gray-100 text-gray-700'}`}>
                {user?.role}
              </span>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="text-sm text-gray-500 mb-1">User Type</div>
              <div className="font-medium text-slate-900">{user?.userType}</div>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Access</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="bg-white rounded-xl p-5 flex items-center gap-4 shadow-sm border-2 border-transparent hover:border-indigo-500 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10 transition-all duration-300 group"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-xl">
                {link.icon}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">{link.label}</h3>
                <p className="text-sm text-gray-500">{link.desc}</p>
              </div>
              <span className="text-gray-300 group-hover:text-indigo-500 transition-colors text-xl">→</span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
