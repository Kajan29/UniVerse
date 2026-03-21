import React from 'react';
import CouncilPageShell from '../CouncilPageShell';

interface AccessDeniedPageProps {
  requiredPermission: string;
}

const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({ requiredPermission }) => {
  return (
    <CouncilPageShell
      title="Access Restricted"
      description="Your current role does not include the permission required for this module."
    >
      <section className="council-card">
        <h3>Permission Missing</h3>
        <p className="mt-2">Required permission: <span className="font-bold text-slate-800">{requiredPermission}</span></p>
        <p className="mt-2">Contact the President or a system administrator if you need temporary access.</p>
      </section>
    </CouncilPageShell>
  );
};

export default AccessDeniedPage;
