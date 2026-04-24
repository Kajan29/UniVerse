import { useEffect, useMemo, useState } from "react";
import { 
  AdminSidebar, 
  AdminNavbar, 
  DashboardOverview, 
  UserManagementPage, 
  SportsManagementPage, 
  MediaClubPage, 
  EventManagementPage, 
  BookingsPage, 
  AdminProfilePage,
  SupportTicketsPage,
  ClubManagementPage,
  StudyAreaCreatorPage,
  DatabaseSettingsPage,
  ReportsAnalyticsPage,
  SettingsPage,
  HeroImageApprovalsPage,
} from "../components/admin";
import { Menu } from "lucide-react";
import { cn } from "../utils/cn";
import { useLocation, useNavigate } from "react-router-dom";

const pageComponents: Record<string, React.ComponentType> = {
  dashboard: DashboardOverview,
  users: UserManagementPage,
  "club-management": ClubManagementPage,
  sports: SportsManagementPage,
  media: MediaClubPage,
  "hero-approvals": HeroImageApprovalsPage,
  events: EventManagementPage,
  tickets: SupportTicketsPage,
  bookings: BookingsPage,
  "study-area": StudyAreaCreatorPage,
  "database-settings": DatabaseSettingsPage,
  reports: ReportsAnalyticsPage,
  settings: SettingsPage,
  profile: AdminProfilePage,
};

const pageTitles: Record<string, string> = {
  dashboard: "Dashboard",
  users: "User Management",
  "club-management": "Club Management",
  sports: "Sports Management",
  media: "Media Club",
  "hero-approvals": "Hero Image Approvals",
  events: "Event Management",
  tickets: "Support Ticket Management",
  bookings: "Study Area Booking Management",
  "study-area": "Study Area Creator",
  "database-settings": "Database Settings",
  reports: "Reports & Analytics",
  settings: "Settings",
  profile: "My Profile",
};

const resolveActiveItemFromPath = (pathname: string): string => {
  const normalizedPath = pathname.toLowerCase();

  if (normalizedPath === "/admin" || normalizedPath === "/admin/" || normalizedPath === "/admin/dashboard") {
    return "dashboard";
  }

  if (!normalizedPath.startsWith("/admin/")) {
    return "dashboard";
  }

  const segment = normalizedPath.replace("/admin/", "").split("/")[0];

  if (segment && (segment in pageComponents || segment === "reports")) {
    return segment;
  }

  return "dashboard";
};

const ComingSoon = ({ title }: { title: string }) => (
  <div className="flex flex-col items-center justify-center h-96 text-center">
    <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center mb-4">
      <span className="text-3xl">🚧</span>
    </div>
    <h2 className="text-xl font-bold text-foreground mb-2">{title}</h2>
    <p className="text-muted-foreground text-sm max-w-xs">This section is under construction. Check back soon for the full feature.</p>
  </div>
);

const AdminDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const routeItem = useMemo(() => resolveActiveItemFromPath(location.pathname), [location.pathname]);

  const [activeItem, setActiveItem] = useState(routeItem);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    setActiveItem(routeItem);
  }, [routeItem]);

  const handleNavigate = (id: string) => {
    const target = id === "dashboard" ? "/admin/dashboard" : `/admin/${id}`;
    setActiveItem(id);
    navigate(target);
  };

  const toggleDark = () => {
    setDarkMode((d) => {
      document.documentElement.classList.toggle("dark", !d);
      return !d;
    });
  };

  const PageComponent = pageComponents[activeItem];
  const pageTitle = pageTitles[activeItem] || activeItem;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setMobileSidebarOpen(false)} />
      )}

      {/* Sidebar — desktop */}
      <div className="hidden md:flex">
        <AdminSidebar
          activeItem={activeItem}
          onItemClick={handleNavigate}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((c) => !c)}
        />
      </div>

      {/* Sidebar — mobile */}
      <div className={cn(
        "fixed top-0 left-0 h-full z-40 md:hidden transition-transform duration-300",
        mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <AdminSidebar
          activeItem={activeItem}
          onItemClick={(id) => {
            handleNavigate(id);
            setMobileSidebarOpen(false);
          }}
          collapsed={false}
          onToggle={() => setMobileSidebarOpen(false)}
        />
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Mobile header */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 bg-card border-b border-border">
          <button onClick={() => setMobileSidebarOpen(true)} className="w-9 h-9 rounded-xl flex items-center justify-center bg-muted text-muted-foreground">
            <Menu size={18} />
          </button>
          <span className="font-extrabold text-lg" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>UniVerse</span>
          <span className="text-sm ml-1 text-muted-foreground">/ {pageTitle}</span>
        </div>

        {/* Navbar */}
        <AdminNavbar darkMode={darkMode} onToggleDark={toggleDark} onNavigate={handleNavigate} />

        {/* Breadcrumb */}
        <div className="hidden md:flex items-center gap-2 px-6 py-2.5 text-xs bg-card border-b border-border text-muted-foreground">
          <span className="font-extrabold" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>UniVerse</span>
          <span>/</span>
          <span className="font-medium text-foreground">{pageTitle}</span>
        </div>

        {/* Page body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {PageComponent ? (
            <PageComponent />
          ) : (
            <ComingSoon title={pageTitle} />
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
