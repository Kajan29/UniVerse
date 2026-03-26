import React from 'react';
import CouncilPageShell from '../CouncilPageShell';
import { useAuth } from '../../../../context/AuthContext';
import { resolveCouncilRole } from '../roleAccess';

const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);

  return (
    <CouncilPageShell
      title="Council Profile"
      description="Personal council identity and account details for SportsCity operations."
    >
      <section className="council-card">
        <h3>Profile Information</h3>
        <p>Use this summary during role-based meetings and operational handovers.</p>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Name</p>
            <p className="mt-1 font-bold text-slate-800">{`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || '-'}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Email</p>
            <p className="mt-1 font-bold text-slate-800">{user?.email || '-'}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Council Role</p>
            <p className="mt-1 font-bold text-slate-800">{role}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Platform Role</p>
            <p className="mt-1 font-bold text-slate-800">{user?.role || '-'}</p>
          </div>
        </div>
      </section>
    </CouncilPageShell>
  );
};

export default ProfilePage;
