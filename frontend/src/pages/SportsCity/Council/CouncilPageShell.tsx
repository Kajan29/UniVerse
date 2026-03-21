import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';
import { resolveCouncilRole } from './roleAccess';
import '../../../styles/SportsCity/Council.css';

interface CouncilPageShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

const CouncilPageShell: React.FC<CouncilPageShellProps> = ({ title, description, children }) => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);

  return (
    <SportsCityLayout>
      <section className="council-page">
        <header className="council-hero">
          <div>
            <p className="council-kicker">Sports Council Command Center</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <div className="council-role-chip">Active Role: {role}</div>
        </header>
        {children}
      </section>
    </SportsCityLayout>
  );
};

export default CouncilPageShell;
