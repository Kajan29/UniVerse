import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { cn } from '../../utils/cn';
import eventManagementService from '../../services/eventManagementService';
import type {
  EventClubMember,
  EventDashboardStats,
  EventFunctionListItem,
  EventMemberRequest,
  EventMemberSummary,
} from '../../types/eventManagement';

// Layout Components
import { EventManagementSidebar } from './layout/EventManagementSidebar';
import { EventManagementNavbar } from './layout/EventManagementNavbar';

// Page Components
import { DashboardOverview } from './pages/DashboardOverview';
import { MemberManagement } from './pages/MemberManagement';
import { EventCreation } from './pages/EventCreation';

type PageKey = 'dashboard' | 'members' | 'events';

const pageComponents: Record<PageKey, React.ComponentType<any>> = {
  dashboard: DashboardOverview,
  members: MemberManagement,
  events: EventCreation,
};

const pageTitles: Record<PageKey, string> = {
  dashboard: "Dashboard",
  members: "Member Management",
  events: "Event Management",
};

function EventManagementDashboard() {
  const [activeItem, setActiveItem] = useState<PageKey>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [stats, setStats] = useState<EventDashboardStats | null>(null);
  const [functions, setFunctions] = useState<EventFunctionListItem[]>([]);
  const [members, setMembers] = useState<EventClubMember[]>([]);
  const [pendingRequests, setPendingRequests] = useState<EventMemberRequest[]>([]);
  const [memberSummary, setMemberSummary] = useState<EventMemberSummary | null>(null);

  const toggleDark = () => {
    setDarkMode((d) => {
      document.documentElement.classList.toggle("dark", !d);
      return !d;
    });
  };

  const loadAll = async () => {
    setLoading(true);
    setError('');

    try {
      const [dashboardData, functionData, memberData, requestData, summaryData] = await Promise.all([
        eventManagementService.getDashboardStats(),
        eventManagementService.getFunctions(),
        eventManagementService.getMembers(),
        eventManagementService.getPendingMemberRequests(),
        eventManagementService.getMemberSummary(),
      ]);

      setStats(dashboardData);
      setFunctions(functionData);
      setMembers(memberData);
      setPendingRequests(requestData);
      setMemberSummary(summaryData);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load event dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Handler functions for child components
  const handleSearchUsers = async (query: string) => {
    try {
      return await eventManagementService.searchUsers(query);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to search users.');
      return [];
    }
  };

  const handleCreateMemberRequest = async (data: { userId: number; requestedPosition: string; reason: string }) => {
    try {
      await eventManagementService.createMemberRequest(data);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create member request.');
      throw err;
    }
  };

  const handleReviewRequest = async (requestId: number, approve: boolean) => {
    try {
      await eventManagementService.reviewMemberRequest(requestId, approve);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to review member request.');
    }
  };

  const handleCreateFunction = async (payload: any) => {
    try {
      await eventManagementService.createFunction(payload);
      await loadAll();
      setActiveItem('dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create event function.');
      throw err;
    }
  };

  const handleUpdatePosition = async (membershipId: number, position: string) => {
    try {
      await eventManagementService.updateMemberPosition(membershipId, position);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update member position.');
      throw err;
    }
  };

  const handleRemoveMember = async (membershipId: number) => {
    try {
      await eventManagementService.removeMember(membershipId);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to remove member.');
      throw err;
    }
  };

  const PageComponent = pageComponents[activeItem];
  const pageTitle = pageTitles[activeItem] || activeItem;

  // Component props based on active page
  const getPageProps = () => {
    switch (activeItem) {
      case 'dashboard':
        return { stats, functions, loading };
      case 'members':
        return {
          members,
          pendingRequests,
          summary: memberSummary,
          onSearch: handleSearchUsers,
          onCreateRequest: handleCreateMemberRequest,
          onReviewRequest: handleReviewRequest,
          onUpdatePosition: handleUpdatePosition,
          onRemoveMember: handleRemoveMember,
        };
      case 'events':
        return { onCreate: handleCreateFunction };
      default:
        return {};
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setMobileSidebarOpen(false)} />
      )}

      {/* Sidebar — desktop */}
      <div className="hidden md:flex">
        <EventManagementSidebar
          activeItem={activeItem}
          onItemClick={(id) => setActiveItem(id as PageKey)}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((c) => !c)}
        />
      </div>

      {/* Sidebar — mobile */}
      <div className={cn(
        "fixed top-0 left-0 h-full z-40 md:hidden transition-transform duration-300",
        mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <EventManagementSidebar
          activeItem={activeItem}
          onItemClick={(id) => { setActiveItem(id as PageKey); setMobileSidebarOpen(false); }}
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
          <span className="font-extrabold text-lg" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 50%, #c4b5fd 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Event Mgmt</span>
          <span className="text-sm ml-1 text-muted-foreground">/ {pageTitle}</span>
        </div>

        {/* Navbar */}
        <EventManagementNavbar darkMode={darkMode} onToggleDark={toggleDark} pageTitle={pageTitle} />

        {/* Breadcrumb */}
        <div className="hidden md:flex items-center gap-2 px-6 py-2.5 text-xs bg-card border-b border-border text-muted-foreground">
          <span className="font-extrabold" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 50%, #c4b5fd 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Event Management</span>
          <span>/</span>
          <span className="font-medium text-foreground">{pageTitle}</span>
        </div>

        {/* Page body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
              {error}
            </div>
          )}
          
          {PageComponent && <PageComponent {...getPageProps()} />}
        </main>
      </div>
    </div>
  );
}

export default EventManagementDashboard;
