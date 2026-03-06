import { useAuth } from '../context/AuthContext';
import { Link, useNavigate, Navigate } from 'react-router-dom';

const roleDescriptions: Record<string, string> = {
  NormalStudent: "Here's your student portal overview.",
  ClubMember: 'You are a member of one or more clubs. Access your club dashboards below.',
};

const roleColors: Record<string, string> = {
  NormalStudent: 'bg-green-100 text-green-700',
  ClubMember: 'bg-purple-100 text-purple-700',
};

// Club dashboard paths mapping
const clubDashboardPaths: Record<string, { path: string; label: string; icon: string; color: string; gradient: string }> = {
  MediaClub: { path: '/media', label: 'Media Club', icon: '📷', color: 'text-blue-600', gradient: 'from-blue-500 to-cyan-500' },
  SportsClub: { path: '/sports-manage', label: 'Sports Club', icon: '⚽', color: 'text-green-600', gradient: 'from-green-500 to-emerald-500' },
  EventManagement: { path: '/events-manage', label: 'Events Management', icon: '🎉', color: 'text-purple-600', gradient: 'from-purple-500 to-pink-500' },
};

function Dashboard() {
  const { user, logout, isAdmin, getClubMemberships, hasAnyClubMembership, isClubLeader, isLoading } = useAuth();
  const navigate = useNavigate();

  // Wait for authentication to load before checking redirects
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect admin users to admin dashboard
  if (isAdmin()) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  // Auto-redirect Event Management leaders to their dashboard
  if (isClubLeader('EventManagement')) {
    return <Navigate to="/events-manage" replace />;
  }

  // Debug: Log club memberships
  console.log('User club memberships:', getClubMemberships());
  console.log('Is Event Management Leader?', isClubLeader('EventManagement'));
  console.log('Is Event Management Member?', getClubMemberships().some(m => m.clubType.toLowerCase().includes('event')));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const quickLinks = [
    { path: '/profile', icon: '👤', label: 'My Profile', desc: 'View and edit your profile' },
    { path: '/settings', icon: '⚙️', label: 'Settings', desc: 'Manage account settings' },
  ];

  // Get the user's club memberships
  const clubMemberships = getClubMemberships();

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
              <div className="text-white/60 text-sm">
                {hasAnyClubMembership() ? `${clubMemberships.length} Club${clubMemberships.length > 1 ? 's' : ''}` : user?.role}
              </div>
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

        {/* Debug Section - Show Event Management link for testing */}
        {getClubMemberships().some(m => m.clubType.toLowerCase().includes('event')) && (
          <div className="mb-8 bg-gradient-to-br from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-2xl p-6 shadow-lg">
            <h3 className="text-xl font-bold text-yellow-900 mb-4 flex items-center gap-2">
              🔍 Debug Panel: Event Management Access
            </h3>
            <div className="space-y-3 text-sm mb-6 bg-white rounded-lg p-4 font-mono">
              <div className="flex items-start gap-2">
                <strong className="text-gray-700 min-w-[140px]:">Is Leader Check:</strong>
                <span className={isClubLeader('EventManagement') ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
                  {isClubLeader('EventManagement') ? '✅ YES - Should redirect!' : '❌ NO - Won\'t redirect'}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <strong className="text-gray-700 min-w-[140px]">User Email:</strong>
                <span className="text-gray-900">{user?.email}</span>
              </div>
              {getClubMemberships().map((m, i) => (
                <div key={i} className="border-t pt-2 mt-2">
                  <div className="text-xs text-gray-500 mb-1">Membership #{i + 1}</div>
                  <div><strong>Club Type:</strong> {m.clubType}</div>
                  <div><strong>Position:</strong> {m.position} {m.positionDisplayName && `(${m.positionDisplayName})`}</div>
                  <div><strong>Is Leadership Flag:</strong> {m.isLeadership ? '✅ true' : '❌ false'}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <Link
                to="/events-manage"
                className="inline-flex items-center gap-2 bg-violet-600 text-white px-6 py-3 rounded-lg hover:bg-violet-700 transition-colors font-semibold shadow-md"
              >
                🎉 Manual Access: Go to Event Management Dashboard
              </Link>
              <button
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors font-semibold"
              >
                🔄 Reload Page
              </button>
            </div>
          </div>
        )}

        {/* Club Memberships Section - Only show if user has club memberships */}
        {hasAnyClubMembership() && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              🏛️ Your Club Dashboards
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {clubMemberships.map((membership) => {
                const clubInfo = clubDashboardPaths[membership.clubType];
                if (!clubInfo) return null;
                
                // Hide Event Management card completely (leaders are auto-redirected)
                if (membership.clubType === 'EventManagement') return null;
                
                return (
                  <Link
                    key={membership.clubType}
                    to={clubInfo.path}
                    className="bg-white rounded-2xl p-6 shadow-sm border-2 border-transparent hover:border-indigo-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 group overflow-hidden relative"
                  >
                    {/* Background gradient accent */}
                    <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${clubInfo.gradient}`} />
                    
                    <div className="flex items-start gap-4">
                      <div className={`w-14 h-14 rounded-xl bg-gradient-to-r ${clubInfo.gradient} flex items-center justify-center text-2xl shadow-lg`}>
                        {clubInfo.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 text-lg group-hover:text-indigo-600 transition-colors">
                          {clubInfo.label}
                        </h3>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            membership.isLeadership 
                              ? 'bg-amber-100 text-amber-700 border border-amber-200' 
                              : 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                          }`}>
                            {membership.isLeadership ? '👑' : '👤'} {membership.positionDisplayName}
                          </span>
                        </div>
                      </div>
                      <span className="text-gray-300 group-hover:text-indigo-500 transition-colors text-2xl font-light">→</span>
                    </div>
                    
                    {/* Access label */}
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <span className="text-sm text-gray-500">
                        {membership.isLeadership ? 'Full dashboard access' : 'Member access'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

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
                {user?.role === 'ClubMember' ? 'Club Member' : user?.role}
              </span>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="text-sm text-gray-500 mb-1">Club Memberships</div>
              <div className="font-medium text-slate-900">
                {clubMemberships.length > 0 ? `${clubMemberships.length} club${clubMemberships.length > 1 ? 's' : ''}` : 'None'}
              </div>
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
