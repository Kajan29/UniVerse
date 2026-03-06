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
import MediaLayout from './pages/media-club/MediaLayout';
import MediaDashboard from './pages/media-club/MediaDashboard';
import GalleryManagement from './pages/media-club/GalleryManagement';
import MemberAnalytics from './pages/media-club/MemberAnalytics';
import HeroImageCustomizer from './pages/media-club/HeroImageCustomizer';
import AIPosterGenerator from './pages/media-club/AIPosterGenerator';
import EventsDashboard from './pages/event-management';
import SportsCityDashboard from './pages/SportsCity/Dashboard/AdminDashboard';

// Landing pages
import Index from './pages/Index';
import Sports from './pages/Sports';
import Gallery from './pages/Gallery';
import Events from './pages/Events';
import About from './pages/About';
import Contact from './pages/Contact';
import SupportTickets from './pages/SupportTickets';
import NotFound from './pages/NotFound';

import Students from './pages/Students';
import Faculty from './pages/Faculty';
import Courses from './pages/Courses';
import Departments from './pages/Departments';
import Attendance from './pages/Attendance';
import Grades from './pages/Grades';
import Library from './pages/Library';
import Fees from './pages/Fees';
import AdminDashboard from './pages/SportsCity/Dashboard/AdminDashboard';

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

// Club Leader route wrapper — redirects users who are not leaders of the specified club
function ClubLeaderRoute({ children, clubType }: { children: React.ReactNode; clubType: string }) {
  const { isAuthenticated, isLoading, isClubLeader, isAdmin } = useAuth();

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

  if (isAdmin()) return <>{children}</>;

  if (!isClubLeader(clubType)) {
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
<<<<<<< HEAD
          {/* Media Club — nested layout with sidebar */}
          <Route path="/media" element={<ClubLeaderRoute clubType="MediaClub"><MediaLayout /></ClubLeaderRoute>}>
            <Route index element={<MediaDashboard />} />
            <Route path="gallery" element={<GalleryManagement />} />
            <Route path="analytics" element={<MemberAnalytics />} />
            <Route path="hero" element={<HeroImageCustomizer />} />
            <Route path="ai-poster" element={<AIPosterGenerator />} />
          </Route>
=======
          <Route path="/media/*" element={<ClubRoute clubType="MediaClub"><MediaDashboard /></ClubRoute>} />
          <Route path="/sports-manage/*" element={<ClubRoute clubType="SportsClub" leadershipOnly><SportsCityDashboard /></ClubRoute>} />
>>>>>>> a990e75 (feat: Load environment variables and refactor SportsCity dashboard access)
          <Route path="/events-manage/*" element={<ClubRoute clubType="EventManagement" leadershipOnly><EventsDashboard /></ClubRoute>} />

          {/* 404 page */}
          <Route path="*" element={<NotFound />} />
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/faculty" element={<Faculty />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/grades" element={<Grades />} />
          <Route path="/library" element={<Library />} />
          <Route path="/fees" element={<Fees />} />
          <Route path="/sports/admin" element={<AdminDashboard />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
