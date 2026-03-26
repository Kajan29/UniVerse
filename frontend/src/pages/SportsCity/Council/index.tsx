import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import FacilitiesPage from '../Booking/FacilitiesPage';
import NewFacilityBookingPage from '../Booking/NewFacilityBookingPage';
import MyBookingsPage from '../../Booking/MyBookingsPage';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';
import { getCouncilLandingPath, hasCouncilPermission, resolveCouncilRole } from './roleAccess';
import { CouncilPermission } from './types';
import AccessDeniedPage from './pages/AccessDeniedPage';
import BookingsPage from './pages/BookingsPage';
import ReportsPage from './pages/ReportsPage';
import TasksPage from './pages/TasksPage';
import MembersPage from './pages/MembersPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import MeetingsPage from './pages/MeetingsPage';
import SportsPage from './pages/SportsPage';
import ProfilePage from './pages/ProfilePage';

const ProtectedModule: React.FC<{ permission: CouncilPermission; children: React.ReactNode }> = ({ permission, children }) => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);

  if (!hasCouncilPermission(role, permission)) {
    return <AccessDeniedPage requiredPermission={permission} />;
  }

  return <>{children}</>;
};

const WrappedMyBookings: React.FC = () => (
  <SportsCityLayout>
    <MyBookingsPage />
  </SportsCityLayout>
);

const SportsCouncilModule: React.FC = () => {
  const { user } = useAuth();
  const role = resolveCouncilRole(user);
  const landingPath = getCouncilLandingPath(role);

  return (
    <Routes>
      <Route path="" element={<Navigate to={landingPath} replace />} />
      <Route path="bookings" element={<ProtectedModule permission="bookings:view"><BookingsPage /></ProtectedModule>} />
      <Route path="members" element={<ProtectedModule permission="members:view"><MembersPage /></ProtectedModule>} />
      <Route path="tasks" element={<ProtectedModule permission="tasks:view"><TasksPage /></ProtectedModule>} />
      <Route path="announcements" element={<ProtectedModule permission="announcements:view"><AnnouncementsPage /></ProtectedModule>} />
      <Route path="meetings" element={<ProtectedModule permission="meetings:view"><MeetingsPage /></ProtectedModule>} />
      <Route path="sports" element={<ProtectedModule permission="sports:view"><SportsPage /></ProtectedModule>} />
      <Route path="reports" element={<ProtectedModule permission="reports:view"><ReportsPage /></ProtectedModule>} />
      <Route path="profile" element={<ProtectedModule permission="profile:view"><ProfilePage /></ProtectedModule>} />

      {/* Existing booking system integration routes */}
      <Route path="facilities" element={<FacilitiesPage />} />
      <Route path="booking/:facilityId" element={<NewFacilityBookingPage />} />
      <Route path="my-bookings" element={<WrappedMyBookings />} />

      <Route path="*" element={<Navigate to={landingPath} replace />} />
    </Routes>
  );
};

export default SportsCouncilModule;
