import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import MediaLayout from './MediaLayout';
import MediaDashboard from './MediaDashboard';
import GalleryManagement from './GalleryManagement';
import MemberAnalytics from './MemberAnalytics';
import MediaMemberManagement from './MediaMemberManagement';
import MediaHeroBuilderPage from './HeroBuilderPage';
import HeroManagementPage from './HeroManagementPage';
import AIPosterGenerator from './AIPosterGenerator';
import AIPosterManagement from './AIPosterManagement';
import AIPosterPublish from './AIPosterPublish';
import ReviewApprovals from './ReviewApprovals';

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
        <Route path="review-approvals" element={<ReviewApprovals />} />
        <Route path="members" element={<MediaMemberManagement />} />
        <Route path="analytics" element={<MemberAnalytics />} />
        <Route path="hero" element={<MediaHeroBuilderPage />} />
        <Route path="hero-management" element={<HeroManagementPage />} />
        <Route path="ai-poster" element={<AIPosterGenerator />} />
        <Route path="ai-poster-management" element={<AIPosterManagement />} />
        <Route path="ai-poster-publish" element={<AIPosterPublish />} />
      </Route>
      <Route path="*" element={<Navigate to="/media" replace />} />
    </Routes>
  );
};

export default MediaModule;
