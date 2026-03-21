import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import FacilitiesPage from '../Booking/FacilitiesPage';
import NewFacilityBookingPage from '../Booking/NewFacilityBookingPage';
import MyBookingsPage from '../../Booking/MyBookingsPage';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';
import { hasCouncilPermission, resolveCouncilRole } from './roleAccess';
import { CouncilPermission } from './types';
import AccessDeniedPage from './pages/AccessDeniedPage';
import ActivityLogPage from './pages/ActivityLogPage';
import AttendancePage from './pages/AttendancePage';
import BookingsPage from './pages/BookingsPage';
import DashboardPage from './pages/DashboardPage';
import EventsPage from './pages/EventsPage';
import NotificationsPage from './pages/NotificationsPage';
import PaymentsPage from './pages/PaymentsPage';
import PointsPage from './pages/PointsPage';
import ReportsPage from './pages/ReportsPage';
import TasksPage from './pages/TasksPage';
import TeamsPage from './pages/TeamsPage';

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
  return (
    <Routes>
      <Route path="" element={<ProtectedModule permission="dashboard:view"><DashboardPage /></ProtectedModule>} />
      <Route path="bookings" element={<ProtectedModule permission="bookings:view"><BookingsPage /></ProtectedModule>} />
      <Route path="tasks" element={<ProtectedModule permission="tasks:view"><TasksPage /></ProtectedModule>} />
      <Route path="points" element={<ProtectedModule permission="points:view"><PointsPage /></ProtectedModule>} />
      <Route path="attendance" element={<ProtectedModule permission="attendance:view"><AttendancePage /></ProtectedModule>} />
      <Route path="teams" element={<ProtectedModule permission="teams:view"><TeamsPage /></ProtectedModule>} />
      <Route path="events" element={<ProtectedModule permission="events:view"><EventsPage /></ProtectedModule>} />
      <Route path="payments" element={<ProtectedModule permission="payments:view"><PaymentsPage /></ProtectedModule>} />
      <Route path="notifications" element={<ProtectedModule permission="notifications:view"><NotificationsPage /></ProtectedModule>} />
      <Route path="reports" element={<ProtectedModule permission="reports:view"><ReportsPage /></ProtectedModule>} />
      <Route path="activity-log" element={<ProtectedModule permission="activity:view"><ActivityLogPage /></ProtectedModule>} />

      {/* Existing booking system integration routes */}
      <Route path="facilities" element={<FacilitiesPage />} />
      <Route path="booking/:facilityId" element={<NewFacilityBookingPage />} />
      <Route path="my-bookings" element={<WrappedMyBookings />} />

      <Route path="*" element={<Navigate to="/sports-manage" replace />} />
    </Routes>
  );
};

export default SportsCouncilModule;
