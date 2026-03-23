import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import MediaLayout from './MediaLayout';
import MediaDashboard from './MediaDashboard';
import GalleryManagement from './GalleryManagement';
import MemberAnalytics from './MemberAnalytics';
import HeroImageCustomizer from './HeroImageCustomizer';
import AIPosterGenerator from './AIPosterGenerator';

const MediaModule: React.FC = () => {
  const { isClubLeader, isAdmin } = useAuth();

  // Media management pages are leader-only (or admin).
  if (!isClubLeader('MediaClub') && !isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <Routes>
      <Route element={<MediaLayout />}>
        <Route index element={<MediaDashboard />} />
        <Route path="gallery" element={<GalleryManagement />} />
        <Route path="analytics" element={<MemberAnalytics />} />
        <Route path="hero" element={<HeroImageCustomizer />} />
        <Route path="ai-poster" element={<AIPosterGenerator />} />
      </Route>
      <Route path="*" element={<Navigate to="/media" replace />} />
    </Routes>
  );
};

export default MediaModule;
