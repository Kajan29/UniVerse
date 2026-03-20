import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ChangePassword from './pages/ChangePassword';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import Profile from './pages/Profile';

// Club dashboards (separate folders)
import MediaDashboard from './pages/media-club';
import EventsDashboard from './pages/event-management';

// SportsCity dashboard (position-based access)
import SportsCityDashboard from './pages/SportsCity/Dashboard/AdminDashboard';
import FacilitiesPage from './pages/SportsCity/Booking/FacilitiesPage';
import NewFacilityBookingPage from './pages/SportsCity/Booking/NewFacilityBookingPage';

// Landing pages
import Index from './pages/Index';
import Sports from './pages/Sports';
import Gallery from './pages/Gallery';
import Events from './pages/Events';
import About from './pages/About';
import Contact from './pages/Contact';
import SupportTickets from './pages/SupportTickets';
import NotFound from './pages/NotFound';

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

  // Force first-login users to change password before accessing any page
  if (user?.isFirstLogin && window.location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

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
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/events" element={<Events />} />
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

          {/* Profile page */}
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

          {/* Role-based dashboards for club members */}
          <Route path="/media/*" element={<ClubRoute clubType="MediaClub"><MediaDashboard /></ClubRoute>} />
          <Route path="/sports-manage" element={<ClubRoute clubType="SportsClub" leadershipOnly><SportsCityDashboard /></ClubRoute>} />
          <Route path="/sports-manage/facilities" element={<ClubRoute clubType="SportsClub" leadershipOnly><FacilitiesPage /></ClubRoute>} />
          <Route path="/sports-manage/booking/:facilityId" element={<ClubRoute clubType="SportsClub" leadershipOnly><NewFacilityBookingPage /></ClubRoute>} />
          <Route path="/events-manage/*" element={<ClubRoute clubType="EventManagement" leadershipOnly><EventsDashboard /></ClubRoute>} />

          {/* 404 page */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
