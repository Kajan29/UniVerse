import { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function TeamModuleShell({ title, subtitle, children }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-100">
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
      <main className="max-w-7xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
