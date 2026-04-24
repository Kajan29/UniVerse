import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Image, BarChart3, MonitorPlay, Sparkles, LogOut, Home, Menu, X, History, Send, Users, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/media', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/media/gallery', label: 'Gallery', icon: Image },
  { to: '/media/review-approvals', label: 'Review Approvals', icon: CheckCircle2 },
  { to: '/media/members', label: 'Members', icon: Users },
  { to: '/media/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/media/hero', label: 'Hero Customizer', icon: MonitorPlay },
  { to: '/media/hero-management', label: 'Hero Management', icon: MonitorPlay },
  { to: '/media/ai-poster', label: 'AI Poster Studio', icon: Sparkles },
  { to: '/media/ai-poster-publish', label: 'Publish Posters', icon: Send },
  { to: '/media/ai-poster-management', label: 'Poster History', icon: History },
];

const MediaLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const mediaClubMembership = user?.clubMemberships?.find((c: { clubType: string }) => c.clubType === 'MediaClub');
  const position = mediaClubMembership?.positionDisplayName || 'Member';

  const handleNavigate = (to: string) => {
    navigate(to);
    setIsMobileMenuOpen(false);
  };

  const renderSidebar = () => (
    <>
      {/* Logo */}
      <div className="px-5 py-6 flex items-center gap-3 border-b border-slate-700">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-lg font-bold text-white shadow-lg">
          🎓
        </div>
        <div>
          <h1 className="text-base font-bold" style={{ background: 'linear-gradient(135deg, #ffffff 0%, #c4b5fd 50%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>UniVerse</h1>
          <p className="text-xs text-gray-400">Media Club</p>
        </div>
      </div>

      {/* Back to Home Button */}
      <div className="px-3 pt-4 pb-2">
        <button
          onClick={() => handleNavigate('/')}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-slate-700 hover:text-white transition-all duration-200 border border-slate-700 hover:border-indigo-500"
        >
          <Home className="w-4 h-4" />
          Back to Home
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setIsMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/20'
                  : 'text-gray-300 hover:bg-slate-700 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white shadow-lg">
            {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-gray-400">{position}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen min-h-[100dvh] bg-gray-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 h-screen lg:h-[100dvh] w-64 bg-gradient-to-b from-slate-900 to-slate-800 text-white flex-col shrink-0 shadow-xl overflow-y-auto">
        {renderSidebar()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {isMobileMenuOpen && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-40 h-screen h-[100dvh] w-72 max-w-[85vw] bg-gradient-to-b from-slate-900 to-slate-800 text-white flex flex-col shadow-2xl overflow-y-auto lg:hidden">
            <div className="flex justify-end p-3 border-b border-slate-700">
              <button
                type="button"
                aria-label="Close menu"
                className="p-2 rounded-lg text-gray-300 hover:bg-slate-700 hover:text-white transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebar()}
          </aside>
        </>
      )}

      {/* Main Content */}
      <main className="w-0 flex-1 min-w-0 overflow-x-hidden">
        <div className="sticky top-0 z-20 border-b border-gray-200 bg-white supports-[backdrop-filter]:bg-white/95 px-4 py-3 supports-[backdrop-filter]:backdrop-blur lg:hidden">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 min-h-[44px] text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <Menu className="w-4 h-4" />
            Menu
          </button>
        </div>
        <div className="p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default MediaLayout;
