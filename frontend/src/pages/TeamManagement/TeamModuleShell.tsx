import { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
  showHeader?: boolean;
  renderLeftSidebar?: () => ReactNode;
}

export default function TeamModuleShell({ title, subtitle, children, showHeader = true, renderLeftSidebar }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-100">
      {showHeader && (
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{title}</h1>
              <p className="text-sm text-slate-500">{subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/team-management/join" className="text-sm px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50">Join Team</Link>
              <Link to="/team-management/request-status" className="text-sm px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50">My Request</Link>
              <div className="text-right hidden sm:block">
                <p className="font-semibold text-slate-800">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-slate-500">{user?.teamRole || user?.role} {user?.teamName ? `- ${user.teamName}` : ''}</p>
              </div>
              <button
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
                className="bg-rose-600 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-rose-700"
              >
                Logout
              </button>
            </div>
          </div>
        </header>
      )}

      {renderLeftSidebar && (
        <div className="hidden lg:block fixed top-0 left-0 h-screen w-72 border-r border-slate-200 bg-white z-30 overflow-y-auto">
          {renderLeftSidebar()}
        </div>
      )}

      {renderLeftSidebar && (
        <div className="lg:hidden px-4 pt-4">
          {renderLeftSidebar()}
        </div>
      )}

      <main className={renderLeftSidebar ? 'lg:ml-72 px-4 md:px-6 lg:px-8 py-6' : 'max-w-7xl mx-auto px-4 py-6'}>
        {children}
      </main>
    </div>
  );
}
