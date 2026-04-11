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
  CreateEventFunctionPayload,
  UpdateEventFunctionPayload,
  EventFunctionDetail,
} from '../../types/eventManagement';

// Layout Components
import { EventManagementSidebar } from './layout/EventManagementSidebar';
import { EventManagementNavbar } from './layout/EventManagementNavbar';

// Page Components
import { DashboardOverview } from './pages/DashboardOverview';
import { MemberManagement } from './pages/MemberManagement';
import { EventsPage } from './pages/EventsPage';
import { EventActivitiesPage } from './pages/EventActivitiesPage';
import { VolunteersPage } from './pages/VolunteersPage';

type PageKey = 'dashboard' | 'members' | 'events' | 'volunteers' | 'activities';

const pageTitles: Record<PageKey, string> = {
  dashboard: "Dashboard",
  members: "Member Management",
  events: "Events",
  volunteers: "Volunteers",
  activities: "Event Activities",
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

  // For activities page - track which event we're viewing
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);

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

  const handleCreateFunction = async (payload: CreateEventFunctionPayload): Promise<EventFunctionDetail> => {
    try {
      const createdEvent = await eventManagementService.createFunction(payload);
      await loadAll();
      return createdEvent;
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create event function.');
      throw err;
    }
  };

  const handleUpdateFunction = async (eventId: number, payload: CreateEventFunctionPayload): Promise<EventFunctionDetail> => {
    try {
      const updatePayload: UpdateEventFunctionPayload = {
        name: payload.name,
        description: payload.description,
        eventDate: payload.eventDate,
        endDate: payload.endDate,
        venue: payload.venue,
        category: payload.category,
        maxAttendees: payload.maxAttendees,
        isFeatured: payload.isFeatured,
        isPublic: payload.isPublic,
      };
      const updatedEvent = await eventManagementService.updateFunction(eventId, updatePayload);
      await loadAll();
      return updatedEvent;
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update event function.');
      throw err;
    }
  };

  const handleUploadImage = async (eventId: number, file: File) => {
    try {
      await eventManagementService.uploadEventImage(eventId, file);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to upload image.');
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

  const handleDeleteFunction = async (eventId: number) => {
    // Note: Confirmation modal is now handled in EventsPage
    try {
      await eventManagementService.deleteFunction(eventId);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to delete event.');
      throw err;
    }
  };

  const handleViewActivities = (eventId: number) => {
    setSelectedEventId(eventId);
    setActiveItem('activities');
  };

  const handleBackToEvents = () => {
    setSelectedEventId(null);
    setActiveItem('events');
  };

  const pageTitle = pageTitles[activeItem] || activeItem;

  // Render the appropriate page based on activeItem
  const renderPage = () => {
    switch (activeItem) {
      case 'dashboard':
        return <DashboardOverview stats={stats} functions={functions} loading={loading} onViewActivities={handleViewActivities} />;
      case 'members':
        return (
          <MemberManagement
            members={members}
            pendingRequests={pendingRequests}
            summary={memberSummary}
            onSearch={handleSearchUsers}
            onCreateRequest={handleCreateMemberRequest}
            onReviewRequest={handleReviewRequest}
            onUpdatePosition={handleUpdatePosition}
            onRemoveMember={handleRemoveMember}
          />
        );
      case 'events':
        return (
          <EventsPage
            events={functions}
            loading={loading}
            onCreate={handleCreateFunction}
            onEdit={handleUpdateFunction}
            onUploadImage={handleUploadImage}
            onDelete={handleDeleteFunction}
            onViewActivities={handleViewActivities}
          />
        );
      case 'activities':
        if (selectedEventId) {
          return (
            <EventActivitiesPage
              eventId={selectedEventId}
              onBack={handleBackToEvents}
            />
          );
        }
        return null;
      case 'volunteers':
        return <VolunteersPage events={functions} />;
      default:
        return null;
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
          activeItem={activeItem === 'activities' ? 'events' : activeItem}
          onItemClick={(id) => {
            setActiveItem(id as PageKey);
            if (id !== 'activities') {
              setSelectedEventId(null);
            }
          }}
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
          activeItem={activeItem === 'activities' ? 'events' : activeItem}
          onItemClick={(id) => {
            setActiveItem(id as PageKey);
            if (id !== 'activities') {
              setSelectedEventId(null);
            }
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

          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default EventManagementDashboard;
