import { useState, useEffect, useMemo } from "react";
import { format } from "date-fns";
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  Eye,
  EyeOff,
  Star,
  StarOff,
  Trash2,
  Search,
  Filter,
  Loader2,
  ChevronDown,
  X,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ExternalLink,
  Activity,
  HandHelping,
  Play,
  Pause,
  Home,
} from "lucide-react";
import {
  adminEventService,
  type AdminEventSummary,
  type AdminEventListItem,
  type AdminEventDetail,
  type AdminActivityListItem,
  type AdminActivityDetail,
  type AdminVolunteerOpportunity,
  type AdminVolunteerSummary,
} from "@/services/adminEventService";

type TabType = "events" | "activities" | "volunteers";

const statusConfig: Record<string, { className: string; label: string }> = {
  Planning: { className: "bg-slate-500/10 text-slate-600 border-slate-500/20", label: "Planning" },
  Open: { className: "bg-green-500/10 text-green-600 border-green-500/20", label: "Open" },
  Closed: { className: "bg-red-500/10 text-red-500 border-red-500/20", label: "Closed" },
  Completed: { className: "bg-blue-500/10 text-blue-600 border-blue-500/20", label: "Completed" },
  Cancelled: { className: "bg-orange-500/10 text-orange-600 border-orange-500/20", label: "Cancelled" },
};

const categoryConfig: Record<string, { className: string }> = {
  Academic: { className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" },
  Cultural: { className: "bg-pink-500/10 text-pink-600 border-pink-500/20" },
  Sports: { className: "bg-green-500/10 text-green-600 border-green-500/20" },
  Club: { className: "bg-purple-500/10 text-purple-600 border-purple-500/20" },
  Workshops: { className: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  Social: { className: "bg-orange-500/10 text-orange-600 border-orange-500/20" },
  Career: { className: "bg-teal-500/10 text-teal-600 border-teal-500/20" },
  Other: { className: "bg-slate-500/10 text-slate-600 border-slate-500/20" },
};

export const EventManagementPage = () => {
  const [activeTab, setActiveTab] = useState<TabType>("events");

  // Events State
  const [summary, setSummary] = useState<AdminEventSummary | null>(null);
  const [events, setEvents] = useState<AdminEventListItem[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<AdminEventDetail | null>(null);

  // Activities State
  const [activities, setActivities] = useState<AdminActivityListItem[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<AdminActivityDetail | null>(null);

  // Volunteers State
  const [volunteerSummary, setVolunteerSummary] = useState<AdminVolunteerSummary | null>(null);
  const [volunteers, setVolunteers] = useState<AdminVolunteerOpportunity[]>([]);

  // Common State
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{ type: "event" | "activity" | "volunteer"; id: number } | null>(null);

  const statuses = ["Planning", "Open", "Closed", "Completed", "Cancelled"];
  const categories = ["Academic", "Cultural", "Sports", "Club", "Workshops", "Social", "Career", "Other"];

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError("");
      const [summaryData, eventsData] = await Promise.all([
        adminEventService.getSummary(),
        adminEventService.getEvents(),
      ]);
      setSummary(summaryData);
      setEvents(eventsData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load events.");
    } finally {
      setLoading(false);
    }
  };

  const loadActivities = async () => {
    try {
      setLoading(true);
      setError("");
      const activitiesData = await adminEventService.getActivities();
      setActivities(activitiesData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load activities.");
    } finally {
      setLoading(false);
    }
  };

  const loadVolunteers = async () => {
    try {
      setLoading(true);
      setError("");
      const [summaryData, volunteersData] = await Promise.all([
        adminEventService.getVolunteerSummary(),
        adminEventService.getVolunteerOpportunities(),
      ]);
      setVolunteerSummary(summaryData);
      setVolunteers(volunteersData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load volunteers.");
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentTab = () => {
    if (activeTab === "events") loadEvents();
    else if (activeTab === "activities") loadActivities();
    else if (activeTab === "volunteers") loadVolunteers();
  };

  useEffect(() => {
    loadCurrentTab();
  }, [activeTab]);

  // Filtered Events
  const filteredEvents = useMemo(() => {
    let result = [...events];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) => e.name.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== "all") result = result.filter((e) => e.status === statusFilter);
    if (categoryFilter !== "all") result = result.filter((e) => e.category === categoryFilter);
    if (visibilityFilter !== "all") result = result.filter((e) => e.isPublic === (visibilityFilter === "public"));
    return result;
  }, [events, search, statusFilter, categoryFilter, visibilityFilter]);

  // Filtered Activities
  const filteredActivities = useMemo(() => {
    let result = [...activities];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (a) => a.name.toLowerCase().includes(q) || a.eventName.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== "all") result = result.filter((a) => a.status === statusFilter);
    return result;
  }, [activities, search, statusFilter]);

  // Filtered Volunteers
  const filteredVolunteers = useMemo(() => {
    let result = [...volunteers];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (v) => v.roleName.toLowerCase().includes(q) || v.eventName.toLowerCase().includes(q) || v.activityName.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== "all") result = result.filter((v) => v.status === statusFilter);
    return result;
  }, [volunteers, search, statusFilter]);

  // Event Actions
  const handleToggleVisibility = async (event: AdminEventListItem) => {
    try {
      setActionLoading(event.id);
      await adminEventService.toggleVisibility(event.id, !event.isPublic);
      setEvents((prev) => prev.map((e) => (e.id === event.id ? { ...e, isPublic: !e.isPublic } : e)));
      setSummary((prev) => prev ? {
        ...prev,
        publicEvents: event.isPublic ? prev.publicEvents - 1 : prev.publicEvents + 1,
        restrictedEvents: event.isPublic ? prev.restrictedEvents + 1 : prev.restrictedEvents - 1,
      } : null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update visibility.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleFeatured = async (event: AdminEventListItem) => {
    try {
      setActionLoading(event.id);
      await adminEventService.toggleFeatured(event.id, !event.isFeatured);
      setEvents((prev) => prev.map((e) => (e.id === event.id ? { ...e, isFeatured: !e.isFeatured } : e)));
      setSummary((prev) => prev ? { ...prev, featuredEvents: event.isFeatured ? prev.featuredEvents - 1 : prev.featuredEvents + 1 } : null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update featured status.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleHomePage = async (event: AdminEventListItem) => {
    try {
      setActionLoading(event.id);
      await adminEventService.toggleHomePage(event.id, !event.showOnHomePage);
      setEvents((prev) => prev.map((e) => (e.id === event.id ? { ...e, showOnHomePage: !e.showOnHomePage } : e)));
      setSummary((prev) => prev ? { ...prev, homePageEvents: event.showOnHomePage ? prev.homePageEvents - 1 : prev.homePageEvents + 1 } : null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update home page display.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateEventStatus = async (eventId: number, newStatus: string) => {
    try {
      setActionLoading(eventId);
      await adminEventService.updateStatus(eventId, newStatus);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, status: newStatus } : e)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update status.");
    } finally {
      setActionLoading(null);
    }
  };

  // Activity Actions
  const handleUpdateActivityStatus = async (activityId: number, newStatus: string) => {
    try {
      setActionLoading(activityId);
      await adminEventService.updateActivityStatus(activityId, newStatus);
      setActivities((prev) => prev.map((a) => (a.id === activityId ? { ...a, status: newStatus } : a)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update activity status.");
    } finally {
      setActionLoading(null);
    }
  };

  // Volunteer Actions
  const handleUpdateVolunteerStatus = async (volunteerId: number, newStatus: string) => {
    try {
      setActionLoading(volunteerId);
      await adminEventService.updateVolunteerStatus(volunteerId, newStatus);
      setVolunteers((prev) => prev.map((v) => (v.id === volunteerId ? { ...v, status: newStatus } : v)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update volunteer status.");
    } finally {
      setActionLoading(null);
    }
  };

  // Delete Handlers
  const handleDelete = async () => {
    if (!showDeleteConfirm) return;
    const { type, id } = showDeleteConfirm;
    try {
      setActionLoading(id);
      if (type === "event") {
        await adminEventService.deleteEvent(id);
        setEvents((prev) => prev.filter((e) => e.id !== id));
        setSummary((prev) => prev ? { ...prev, totalEvents: prev.totalEvents - 1 } : null);
      } else if (type === "activity") {
        await adminEventService.deleteActivity(id);
        setActivities((prev) => prev.filter((a) => a.id !== id));
      } else if (type === "volunteer") {
        await adminEventService.deleteVolunteer(id);
        setVolunteers((prev) => prev.filter((v) => v.id !== id));
      }
      setShowDeleteConfirm(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete.");
    } finally {
      setActionLoading(null);
    }
  };

  const openEventDetail = async (eventId: number) => {
    try {
      setActionLoading(eventId);
      const detail = await adminEventService.getEventById(eventId);
      setSelectedEvent(detail);
      setShowDetailModal(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load event details.");
    } finally {
      setActionLoading(null);
    }
  };

  const openActivityDetail = async (activityId: number) => {
    try {
      setActionLoading(activityId);
      const detail = await adminEventService.getActivityById(activityId);
      setSelectedActivity(detail);
      setShowActivityModal(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load activity details.");
    } finally {
      setActionLoading(null);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setVisibilityFilter("all");
  };

  const hasActiveFilters = search.trim() || statusFilter !== "all" || categoryFilter !== "all" || visibilityFilter !== "all";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Event Management</h1>
          <p className="text-sm mt-0.5 text-muted-foreground">
            Manage events, activities, and volunteer opportunities
          </p>
        </div>
        <button
          onClick={loadCurrentTab}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-700 px-4 py-3 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2"><AlertCircle size={16} />{error}</div>
          <button onClick={() => setError("")} className="hover:bg-red-500/20 p-1 rounded"><X size={14} /></button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-4">
        {[
          { id: "events" as TabType, label: "Events", icon: Calendar, count: summary?.totalEvents },
          { id: "activities" as TabType, label: "Activities", icon: Activity, count: activities.length },
          { id: "volunteers" as TabType, label: "Volunteers", icon: HandHelping, count: volunteerSummary?.totalOpportunities },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
            {tab.count !== undefined && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                activeTab === tab.id ? "bg-primary-foreground/20" : "bg-background"
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Stats Cards */}
      {activeTab === "events" && summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: "Total", value: summary.totalEvents, color: "text-primary" },
            { label: "Public", value: summary.publicEvents, color: "text-green-500" },
            { label: "Restricted", value: summary.restrictedEvents, color: "text-red-500" },
            { label: "Featured", value: summary.featuredEvents, color: "text-yellow-500" },
            { label: "Home Page", value: summary.homePageEvents, color: "text-cyan-500" },
            { label: "Upcoming", value: summary.upcomingEvents, color: "text-blue-500" },
            { label: "Open Reg.", value: summary.openRegistration, color: "text-purple-500" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl p-4 shadow-card bg-card border border-border">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === "volunteers" && volunteerSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Total Roles", value: volunteerSummary.totalOpportunities, color: "text-primary" },
            { label: "Open", value: volunteerSummary.openOpportunities, color: "text-green-500" },
            { label: "Needed", value: volunteerSummary.totalNeeded, color: "text-blue-500" },
            { label: "Confirmed", value: volunteerSummary.totalConfirmed, color: "text-purple-500" },
            { label: "Fill Rate", value: `${volunteerSummary.fillRate}%`, color: "text-orange-500" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl p-4 shadow-card bg-card border border-border">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Home Page Visibility Info - Events Tab Only */}
      {activeTab === "events" && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            <Home size={18} className="text-cyan-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-cyan-900 text-sm">Home Page Control</p>
            <p className="text-sm text-cyan-800 mt-1">
              Use the <span className="font-semibold">Home button</span> in the Actions column to explicitly approve events for display on the home page. Events will NOT appear on the home page unless the Home button is active (filled).
            </p>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
            hasActiveFilters ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
          }`}
        >
          <Filter size={16} />
          Filters
          <ChevronDown size={14} className={`transition-transform ${showFilters ? "rotate-180" : ""}`} />
        </button>
        {hasActiveFilters && (
          <button onClick={clearFilters} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-muted">
            <X size={14} />Clear
          </button>
        )}
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="rounded-xl border border-border bg-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm">
              <option value="all">All Statuses</option>
              {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {activeTab === "events" && (
            <>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Category</label>
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm">
                  <option value="all">All Categories</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Visibility</label>
                <select value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm">
                  <option value="all">All Events</option>
                  <option value="public">Public Only</option>
                  <option value="restricted">Restricted Only</option>
                </select>
              </div>
            </>
          )}
        </div>
      )}

      {/* Events Table */}
      {activeTab === "events" && (
        <div className="rounded-2xl shadow-card bg-card border border-border">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-foreground">All Events <span className="ml-2 text-sm font-normal text-muted-foreground">({filteredEvents.length})</span></h3>
            {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-muted">
                  {["Event", "Date & Venue", "Category", "Status", "Visibility", "Registrations", "Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider first:pl-5 text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredEvents.length === 0 && !loading && (
                  <tr><td colSpan={7} className="px-5 py-12 text-sm text-center text-muted-foreground"><Calendar size={40} className="mx-auto mb-3 opacity-30" />No events found.</td></tr>
                )}
                {filteredEvents.map((event, i) => {
                  const statusInfo = statusConfig[event.status] ?? statusConfig.Planning;
                  const categoryInfo = categoryConfig[event.category] ?? categoryConfig.Other;
                  const eventDate = new Date(event.eventDate);
                  const isPast = eventDate < new Date();
                  return (
                    <tr key={event.id} className={`${i < filteredEvents.length - 1 ? "border-b border-border" : ""} ${!event.isPublic ? "bg-red-500/5" : ""}`}>
                      <td className="pl-5 pr-4 py-4">
                        <div className="flex items-start gap-3">
                          {event.thumbnailUrl ? (
                            <img src={event.thumbnailUrl} alt={event.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                          ) : (
                            <div className="w-12 h-12 rounded-lg gradient-primary flex items-center justify-center text-white flex-shrink-0"><Calendar size={20} /></div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate max-w-[200px]">{event.name}</p>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {event.isFeatured && <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/10 text-yellow-600 border border-yellow-500/20"><Star size={10} fill="currentColor" />Featured</span>}
                              {event.showOnHomePage && <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-600 border border-cyan-500/20"><Home size={10} />Home</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-sm">
                          <div className="flex items-center gap-1.5 text-foreground"><Clock size={12} className="text-muted-foreground" />{format(eventDate, "MMM d, yyyy")}{isPast && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-500/10 text-slate-500">Past</span>}</div>
                          <div className="flex items-center gap-1.5 text-muted-foreground text-xs mt-1"><MapPin size={12} /><span className="truncate max-w-[120px]">{event.venue}</span></div>
                        </div>
                      </td>
                      <td className="px-4 py-4"><span className={`inline-flex text-[10px] px-2 py-1 rounded-full border font-medium ${categoryInfo.className}`}>{event.category}</span></td>
                      <td className="px-4 py-4">
                        <select value={event.status} onChange={(e) => handleUpdateEventStatus(event.id, e.target.value)} disabled={actionLoading === event.id} className={`text-[10px] px-2 py-1 rounded-lg border font-semibold cursor-pointer disabled:opacity-50 ${statusInfo.className}`}>
                          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        <button onClick={() => handleToggleVisibility(event)} disabled={actionLoading === event.id} className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-all disabled:opacity-50 ${event.isPublic ? "bg-green-500/10 text-green-600 border-green-500/20 hover:bg-green-500/20" : "bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20"}`}>
                          {event.isPublic ? <><Eye size={12} /> Public</> : <><EyeOff size={12} /> Restricted</>}
                        </button>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2"><Users size={14} className="text-muted-foreground" /><span className="text-sm font-medium text-foreground">{event.currentAttendees}{event.maxAttendees > 0 && <span className="text-muted-foreground">/{event.maxAttendees}</span>}</span></div>
                        {event.maxAttendees > 0 && <div className="mt-1.5 w-20 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, (event.currentAttendees / event.maxAttendees) * 100)}%` }} /></div>}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => handleToggleFeatured(event)} disabled={actionLoading === event.id} title={event.isFeatured ? "Remove featured" : "Make featured"} className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${event.isFeatured ? "bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>{event.isFeatured ? <Star size={14} fill="currentColor" /> : <StarOff size={14} />}</button>
                          <button onClick={() => handleToggleHomePage(event)} disabled={actionLoading === event.id} title={event.showOnHomePage ? "Remove from home page" : "Show on home page"} className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${event.showOnHomePage ? "bg-cyan-500/10 text-cyan-600 hover:bg-cyan-500/20" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}><Home size={14} className={event.showOnHomePage ? "fill-current" : ""} /></button>
                          <button onClick={() => openEventDetail(event.id)} disabled={actionLoading === event.id} title="View details" className="p-2 rounded-lg bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors disabled:opacity-50"><ExternalLink size={14} /></button>
                          <button onClick={() => setShowDeleteConfirm({ type: "event", id: event.id })} disabled={actionLoading === event.id} title="Delete" className="p-2 rounded-lg bg-muted text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-colors disabled:opacity-50"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Activities Table */}
      {activeTab === "activities" && (
        <div className="rounded-2xl shadow-card bg-card border border-border">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-foreground">All Activities <span className="ml-2 text-sm font-normal text-muted-foreground">({filteredActivities.length})</span></h3>
            {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-muted">
                  {["Activity", "Event", "Time", "Type", "Status", "Participants", "Volunteers", "Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider first:pl-5 text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredActivities.length === 0 && !loading && (
                  <tr><td colSpan={8} className="px-5 py-12 text-sm text-center text-muted-foreground"><Activity size={40} className="mx-auto mb-3 opacity-30" />No activities found.</td></tr>
                )}
                {filteredActivities.map((activity, i) => {
                  const statusInfo = statusConfig[activity.status] ?? statusConfig.Planning;
                  return (
                    <tr key={activity.id} className={i < filteredActivities.length - 1 ? "border-b border-border" : ""}>
                      <td className="pl-5 pr-4 py-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate max-w-[180px]">{activity.name}</p>
                          <span className={`inline-flex text-[10px] px-1.5 py-0.5 rounded mt-1 ${categoryConfig[activity.category]?.className ?? "bg-slate-500/10 text-slate-600"}`}>{activity.category}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4"><p className="text-sm text-foreground truncate max-w-[150px]">{activity.eventName}</p>{activity.eventDate && <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(activity.eventDate), "MMM d, yyyy")}</p>}</td>
                      <td className="px-4 py-4 text-xs text-muted-foreground">
                        <div>{format(new Date(activity.startTime), "h:mm a")}</div>
                        <div className="text-[10px]">to {format(new Date(activity.endTime), "h:mm a")}</div>
                      </td>
                      <td className="px-4 py-4"><span className={`inline-flex text-[10px] px-2 py-1 rounded-full border font-medium ${activity.activityType === "Group" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" : "bg-purple-500/10 text-purple-600 border-purple-500/20"}`}>{activity.activityType}</span></td>
                      <td className="px-4 py-4">
                        <select value={activity.status} onChange={(e) => handleUpdateActivityStatus(activity.id, e.target.value)} disabled={actionLoading === activity.id} className={`text-[10px] px-2 py-1 rounded-lg border font-semibold cursor-pointer disabled:opacity-50 ${statusInfo.className}`}>
                          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-4"><span className="text-sm font-medium text-foreground">{activity.currentParticipants}{activity.maxParticipants > 0 && <span className="text-muted-foreground">/{activity.maxParticipants}</span>}</span></td>
                      <td className="px-4 py-4"><span className="text-sm font-medium text-foreground">{activity.totalVolunteersConfirmed}/{activity.totalVolunteersNeeded}</span><p className="text-xs text-muted-foreground">{activity.volunteerRolesCount} roles</p></td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => openActivityDetail(activity.id)} disabled={actionLoading === activity.id} title="View details" className="p-2 rounded-lg bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors disabled:opacity-50"><ExternalLink size={14} /></button>
                          <button onClick={() => setShowDeleteConfirm({ type: "activity", id: activity.id })} disabled={actionLoading === activity.id} title="Delete" className="p-2 rounded-lg bg-muted text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-colors disabled:opacity-50"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Volunteers Table */}
      {activeTab === "volunteers" && (
        <div className="rounded-2xl shadow-card bg-card border border-border">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Volunteer Opportunities <span className="ml-2 text-sm font-normal text-muted-foreground">({filteredVolunteers.length})</span></h3>
            {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-muted">
                  {["Role", "Activity / Event", "Slots", "Status", "Created", "Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider first:pl-5 text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredVolunteers.length === 0 && !loading && (
                  <tr><td colSpan={6} className="px-5 py-12 text-sm text-center text-muted-foreground"><HandHelping size={40} className="mx-auto mb-3 opacity-30" />No volunteer opportunities found.</td></tr>
                )}
                {filteredVolunteers.map((vol, i) => (
                  <tr key={vol.id} className={i < filteredVolunteers.length - 1 ? "border-b border-border" : ""}>
                    <td className="pl-5 pr-4 py-4">
                      <p className="text-sm font-semibold text-foreground">{vol.roleName}</p>
                      {vol.notes && <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]">{vol.notes}</p>}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-foreground">{vol.activityName}</p>
                      <p className="text-xs text-muted-foreground">{vol.eventName}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{vol.confirmedCount}/{vol.neededCount}</span>
                        {vol.availableSlots > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-500/10 text-green-600">{vol.availableSlots} open</span>}
                      </div>
                      <div className="mt-1.5 w-16 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, (vol.confirmedCount / vol.neededCount) * 100)}%` }} /></div>
                    </td>
                    <td className="px-4 py-4">
                      <button onClick={() => handleUpdateVolunteerStatus(vol.id, vol.status === "Open" ? "Closed" : "Open")} disabled={actionLoading === vol.id} className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-all disabled:opacity-50 ${vol.status === "Open" ? "bg-green-500/10 text-green-600 border-green-500/20 hover:bg-green-500/20" : "bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20"}`}>
                        {vol.status === "Open" ? <><Play size={12} /> Open</> : <><Pause size={12} /> Closed</>}
                      </button>
                    </td>
                    <td className="px-4 py-4 text-xs text-muted-foreground">{format(new Date(vol.createdAt), "MMM d, yyyy")}</td>
                    <td className="px-4 py-4">
                      <button onClick={() => setShowDeleteConfirm({ type: "volunteer", id: vol.id })} disabled={actionLoading === vol.id} title="Delete" className="p-2 rounded-lg bg-muted text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-colors disabled:opacity-50"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center"><AlertCircle size={24} className="text-red-500" /></div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">Delete {showDeleteConfirm.type}</h3>
                <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-6">Are you sure you want to delete this {showDeleteConfirm.type}?</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted transition-colors">Cancel</button>
              <button onClick={handleDelete} disabled={actionLoading === showDeleteConfirm.id} className="px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center gap-2">
                {actionLoading === showDeleteConfirm.id && <Loader2 size={14} className="animate-spin" />}Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Event Detail Modal */}
      {showDetailModal && selectedEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div><h3 className="text-lg font-semibold text-foreground">{selectedEvent.name}</h3><p className="text-sm text-muted-foreground mt-0.5">Event Details</p></div>
              <button onClick={() => { setShowDetailModal(false); setSelectedEvent(null); }} className="p-2 rounded-lg hover:bg-muted transition-colors"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {selectedEvent.imageUrl && <img src={selectedEvent.imageUrl} alt={selectedEvent.name} className="w-full h-48 object-cover rounded-xl" />}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Date</p><p className="text-sm font-medium text-foreground mt-1">{format(new Date(selectedEvent.eventDate), "PPP")}</p></div>
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Venue</p><p className="text-sm font-medium text-foreground mt-1">{selectedEvent.venue}</p></div>
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Category</p><p className="text-sm font-medium text-foreground mt-1">{selectedEvent.category}</p></div>
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Status</p><p className="text-sm font-medium text-foreground mt-1">{selectedEvent.status}</p></div>
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Visibility</p><p className="text-sm font-medium text-foreground mt-1 flex items-center gap-1.5">{selectedEvent.isPublic ? <><CheckCircle2 size={14} className="text-green-500" /> Public</> : <><XCircle size={14} className="text-red-500" /> Restricted</>}</p></div>
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Registrations</p><p className="text-sm font-medium text-foreground mt-1">{selectedEvent.currentAttendees}{selectedEvent.maxAttendees > 0 && ` / ${selectedEvent.maxAttendees}`}</p></div>
              </div>
              {selectedEvent.description && <div><h4 className="text-sm font-semibold text-foreground mb-2">Description</h4><p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedEvent.description}</p></div>}
              {selectedEvent.registrations && selectedEvent.registrations.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-3">Registrations ({selectedEvent.registrations.length})</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selectedEvent.registrations.map((reg) => (
                      <div key={reg.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div><p className="text-sm font-medium text-foreground">{reg.userName}</p><p className="text-xs text-muted-foreground">{reg.userEmail}</p></div>
                        <div className="text-right"><span className={`text-[10px] px-2 py-1 rounded-lg font-semibold ${reg.status === "Attended" ? "bg-green-500/10 text-green-600" : reg.status === "Cancelled" ? "bg-red-500/10 text-red-500" : "bg-blue-500/10 text-blue-600"}`}>{reg.status}</span><p className="text-xs text-muted-foreground mt-1">{format(new Date(reg.registeredAt), "MMM d, yyyy")}</p></div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="text-xs text-muted-foreground border-t border-border pt-4 space-y-1">
                {selectedEvent.createdBy && <p>Created by: {selectedEvent.createdBy}</p>}
                <p>Created: {format(new Date(selectedEvent.createdAt), "PPP")}</p>
                {selectedEvent.updatedAt && <p>Last updated: {format(new Date(selectedEvent.updatedAt), "PPP")}</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Activity Detail Modal */}
      {showActivityModal && selectedActivity && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div><h3 className="text-lg font-semibold text-foreground">{selectedActivity.name}</h3><p className="text-sm text-muted-foreground mt-0.5">{selectedActivity.eventName}</p></div>
              <button onClick={() => { setShowActivityModal(false); setSelectedActivity(null); }} className="p-2 rounded-lg hover:bg-muted transition-colors"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Time</p><p className="text-sm font-medium text-foreground mt-1">{format(new Date(selectedActivity.startTime), "h:mm a")} - {format(new Date(selectedActivity.endTime), "h:mm a")}</p></div>
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Type</p><p className="text-sm font-medium text-foreground mt-1">{selectedActivity.activityType}</p></div>
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Category</p><p className="text-sm font-medium text-foreground mt-1">{selectedActivity.category}</p></div>
                <div className="bg-muted/50 rounded-xl p-4"><p className="text-xs text-muted-foreground">Status</p><p className="text-sm font-medium text-foreground mt-1">{selectedActivity.status}</p></div>
              </div>
              {selectedActivity.description && <div><h4 className="text-sm font-semibold text-foreground mb-2">Description</h4><p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedActivity.description}</p></div>}
              {selectedActivity.participants && selectedActivity.participants.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-3">Participants ({selectedActivity.participants.length})</h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {selectedActivity.participants.map((p) => (
                      <div key={p.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div><p className="text-sm font-medium text-foreground">{p.userName}</p><p className="text-xs text-muted-foreground">{p.userEmail}</p></div>
                        <span className={`text-[10px] px-2 py-1 rounded-lg font-semibold ${p.status === "Joined" ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-500"}`}>{p.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {selectedActivity.volunteerOpportunities && selectedActivity.volunteerOpportunities.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-3">Volunteer Roles ({selectedActivity.volunteerOpportunities.length})</h4>
                  <div className="space-y-2">
                    {selectedActivity.volunteerOpportunities.map((v) => (
                      <div key={v.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div><p className="text-sm font-medium text-foreground">{v.roleName}</p>{v.notes && <p className="text-xs text-muted-foreground">{v.notes}</p>}</div>
                        <div className="text-right"><span className="text-sm font-medium text-foreground">{v.confirmedCount}/{v.neededCount}</span><span className={`ml-2 text-[10px] px-2 py-1 rounded-lg font-semibold ${v.status === "Open" ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-500"}`}>{v.status}</span></div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
