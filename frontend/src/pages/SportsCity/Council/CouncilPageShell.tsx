import React from 'react';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';

interface CouncilPageShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

const CouncilPageShell: React.FC<CouncilPageShellProps> = ({ title, description, children }) => {
  return (
    <SportsCityLayout>
      <section className="council-page">
        {children}
      </section>
    </SportsCityLayout>
  );
};

export default CouncilPageShell;
