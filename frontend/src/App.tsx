import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from './components/ui/toaster';

// Pages
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ChangePassword from './pages/ChangePassword';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';

// Profile Dashboard
import {
  ProfileLayout,
  ProfileOverview,
  ProfileEdit,
  ProfileTickets,
  ProfileClubs,
  ProfileBookings,
  ProfileSettings,
  ProfileMediaSubmissions,
} from './pages/profile';

// Club dashboards (separate folders)
import MediaDashboard from './pages/media-club';
import EventsDashboard from './pages/event-management';

// SportsCity dashboard (position-based access)
import SportsCouncilModule from './pages/SportsCity/Council';

// Landing pages
import Index from './pages/Index';
import Sports from './pages/Sports';
import SportDetailsPage from './pages/SportsHub/SportDetailsPage';
import TeamsPage from './pages/SportsHub/TeamsPage';
import MatchDetailsPage from './pages/SportsHub/MatchDetailsPage';
import TeamDetailsPage from './pages/SportsHub/TeamDetailsPage';
import PlayerPerformancePage from './pages/SportsHub/PlayerPerformancePage';
import CricketLiveDashboardPage from './pages/SportsLive/CricketLiveDashboardPage';
import CricketMatchDetailsPage from './pages/SportsLive/CricketMatchDetailsPage';
import Gallery from './pages/Gallery';
import Events from './pages/Events';
import EventDetails from './pages/EventDetails';
import About from './pages/About';
import Contact from './pages/Contact';
import SupportTickets from './pages/SupportTickets';
import NotFound from './pages/NotFound';
import PresidentDashboardPage from './pages/TeamManagement/PresidentDashboardPage';
import CaptainDashboardPage from './pages/TeamManagement/CaptainDashboardPage';
import MemberDashboardPage from './pages/TeamManagement/MemberDashboardPage';
import JoinTeamPage from './pages/TeamManagement/JoinTeamPage';
import MyRequestStatusPage from './pages/TeamManagement/MyRequestStatusPage';
import FacilitiesPage from './pages/SportsCity/Booking/FacilitiesPage';
import NewFacilityBookingPage from './pages/SportsCity/Booking/NewFacilityBookingPage';
import { getTeamDashboardPath, normalizeTeamRole } from './utils/teamDashboard';
import { resolveCouncilRole } from './pages/SportsCity/Council/roleAccess';

// Protected route wrapper — redirects unauthenticated users to login
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="auth-page">
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <span className="spinner" style={{ width: 32, height: 32 }} />
          <p style={{ marginTop: 12, opacity: 0.6 }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <>{children}</>;
}

// Admin route wrapper — redirects non-admin users to regular dashboard
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user, isAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="auth-page">
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <span className="spinner" style={{ width: 32, height: 32 }} />
          <p style={{ marginTop: 12, opacity: 0.6 }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  // Check if user is admin
  if (!isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// Club route wrapper — redirects users who are not members of the specified club
function ClubRoute({ children, clubType, leadershipOnly = false }: { children: React.ReactNode; clubType: string; leadershipOnly?: boolean }) {
  const { isAuthenticated, isLoading, user, isClubMember, isClubLeader, isAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="auth-page">
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <span className="spinner" style={{ width: 32, height: 32 }} />
          <p style={{ marginTop: 12, opacity: 0.6 }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  // Admins can access all club dashboards
  if (isAdmin()) {
    return <>{children}</>;
  }

  // Check if user is a member of this club
  if (!isClubMember(clubType)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (leadershipOnly && !isClubLeader(clubType)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function TeamRoleRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles: string[] }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="auth-page">
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <span className="spinner" style={{ width: 32, height: 32 }} />
          <p style={{ marginTop: 12, opacity: 0.6 }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const normalizedRole = normalizeTeamRole(user?.teamRole);
  const canAccess = normalizedRole !== null && allowedRoles.some((role) => role === normalizedRole);

  if (!canAccess) {
    const dashboardPath = getTeamDashboardPath(user?.teamRole);
    return <Navigate to={dashboardPath ?? '/dashboard'} replace />;
  }

  return <>{children}</>;
}

function LeadershipRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="auth-page">
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <span className="spinner" style={{ width: 32, height: 32 }} />
          <p style={{ marginTop: 12, opacity: 0.6 }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const normalizedRole = normalizeTeamRole(user?.teamRole);
  const councilRole = resolveCouncilRole(user);
  const canAccess = (normalizedRole !== null && ['President', 'Secretary', 'Coach'].includes(normalizedRole)) || councilRole === 'President';

  if (!canAccess) {
    const dashboardPath = getTeamDashboardPath(user?.teamRole);
    return <Navigate to={dashboardPath ?? '/dashboard'} replace />;
  }

  return <>{children}</>;
}

// Public route wrapper (redirect to home if already logged in - they can still browse)
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;
  // For login/forgot-password, redirect authenticated users to home
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          {/* Public landing pages */}
          <Route path="/" element={<Index />} />
          <Route path="/sports" element={<Sports />} />
          <Route path="/sports/:sportId" element={<SportDetailsPage />} />
          <Route path="/sports/:sportId/teams" element={<TeamsPage />} />
          <Route path="/sports/matches/:matchId" element={<MatchDetailsPage />} />
          <Route path="/sports/teams/:teamId" element={<TeamDetailsPage />} />
          <Route path="/sports/players/:playerId" element={<PlayerPerformancePage />} />
          <Route path="/sports/cricket/live" element={<CricketLiveDashboardPage />} />
          <Route path="/sports/cricket/matches/:matchId" element={<CricketMatchDetailsPage />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetails />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />

          {/* Auth routes */}
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
          <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />

          {/* Admin dashboard routes */}
          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/*" element={<AdminRoute><AdminDashboard /></AdminRoute>} />

          {/* User dashboard */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/my-tickets" element={<ProtectedRoute><SupportTickets /></ProtectedRoute>} />

          {/* Profile dashboard with nested routes */}
          <Route path="/profile" element={<ProtectedRoute><ProfileLayout /></ProtectedRoute>}>
            <Route index element={<ProfileOverview />} />
            <Route path="edit" element={<ProfileEdit />} />
            <Route path="tickets" element={<ProfileTickets />} />
            <Route path="clubs" element={<ProfileClubs />} />
            <Route path="bookings" element={<ProfileBookings />} />
            <Route path="settings" element={<ProfileSettings />} />
            <Route path="media-gallery" element={<ProfileMediaSubmissions />} />
          </Route>

          {/* Team management routes */}
          <Route path="/team-management/coach" element={<Navigate to="/team-management/president" replace />} />
          <Route
            path="/team-management/president"
            element={<LeadershipRoute><PresidentDashboardPage /></LeadershipRoute>}
          />
          <Route
            path="/team-management/captain"
            element={<TeamRoleRoute allowedRoles={['Captain']}><CaptainDashboardPage /></TeamRoleRoute>}
          />
          <Route
            path="/team-management/member"
            element={<TeamRoleRoute allowedRoles={['Member', 'NormalStudent']}><MemberDashboardPage /></TeamRoleRoute>}
          />
          <Route path="/team-management/join" element={<ProtectedRoute><JoinTeamPage /></ProtectedRoute>} />
          <Route path="/team-management/request-status" element={<ProtectedRoute><MyRequestStatusPage /></ProtectedRoute>} />

          {/* Facility routes for all authenticated users (including normal students) */}
          <Route path="/sports-manage/facilities" element={<ProtectedRoute><FacilitiesPage /></ProtectedRoute>} />
          <Route path="/sports-manage/booking/:facilityId" element={<ProtectedRoute><NewFacilityBookingPage /></ProtectedRoute>} />

          {/* Role-based dashboards for club members */}
          <Route path="/media/*" element={<ClubRoute clubType="MediaClub"><MediaDashboard /></ClubRoute>} />
          <Route path="/sports-manage/*" element={<ClubRoute clubType="SportsClub"><SportsCouncilModule /></ClubRoute>} />
          <Route path="/events-manage/*" element={<ClubRoute clubType="EventManagement" leadershipOnly><EventsDashboard /></ClubRoute>} />

          {/* 404 page */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </Router>
    </AuthProvider>
  );
}

export default App;
