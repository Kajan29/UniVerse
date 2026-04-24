import { useState, useEffect } from "react";
import {
  Plus,
  Users, Search, CheckCircle2, XCircle,
  UserCheck, Loader2, HandHeart, ChevronDown, ChevronUp,
  Paintbrush, UtensilsCrossed, Megaphone, ShieldCheck,
  Star, Settings2, CalendarDays, PartyPopper, User, ArrowRight, X
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "../../../utils/cn";
import eventManagementService from "../../../services/eventManagementService";
import type {
  EventActivity,
  EventFunctionDetail,
  EventFunctionListItem,
  EventReviewPayload,
} from "../../../types/eventManagement";

interface VolunteerOpportunity {
  id: number;
  eventId: number;
  eventName: string;
  activityId: number;
  activityName: string;
  roleName: string;
  notes: string;
  neededCount: number;
  confirmedCount: number;
  status: string;
  applications?: VolunteerApplication[];
}

interface VolunteerApplication {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  studentId?: string;
  notes?: string;
  appliedAt: string;
  status: string;
}

interface VolunteersPageProps {
  events: EventFunctionListItem[];
  selectedEventId?: number | null;
  onSelectEvent?: (eventId: number | null) => void;
  onManageActivities?: (eventId: number) => void;
}

const roleIcons: Record<string, typeof HandHeart> = {
  "Decoration": Paintbrush,
  "Food Management": UtensilsCrossed,
  "Coordination": Megaphone,
  "Security": ShieldCheck,
  "Stage Setup": Star,
  "Technical": Settings2,
};

const getRoleIcon = (roleName: string) => {
  const key = Object.keys(roleIcons).find((k) =>
    roleName.toLowerCase().includes(k.toLowerCase())
  );
  return key ? roleIcons[key] : HandHeart;
};

const statusColors: Record<string, string> = {
  Open: "bg-green-100 text-green-700 border-green-200",
  Closed: "bg-gray-100 text-gray-700 border-gray-200",
  Full: "bg-blue-100 text-blue-700 border-blue-200",
};

const appStatusColors: Record<string, string> = {
  Pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Approved: "bg-green-100 text-green-700 border-green-200",
  Rejected: "bg-red-100 text-red-700 border-red-200",
};

// Group volunteer opportunities by event
type EventGroup = {
  eventId: number;
  eventName: string;
  opportunities: VolunteerOpportunity[];
};

export const VolunteersPage = ({
  events,
  selectedEventId = null,
  onSelectEvent,
  onManageActivities,
}: VolunteersPageProps) => {
  const [volunteers, setVolunteers] = useState<VolunteerOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterEvent, setFilterEvent] = useState(() => (selectedEventId ? selectedEventId.toString() : "All"));
  const [filterStatus, setFilterStatus] = useState("All");
  const [expandedOpportunity, setExpandedOpportunity] = useState<number | null>(null);
  const [expandedEvent, setExpandedEvent] = useState<number | null>(null);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [selectedEventDetail, setSelectedEventDetail] = useState<EventFunctionDetail | null>(null);
  const [loadingSelectedEvent, setLoadingSelectedEvent] = useState(false);
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);

  const loadVolunteers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await eventManagementService.getAllVolunteers();
      setVolunteers(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load volunteer data.");
      setVolunteers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVolunteers();
  }, []);

  useEffect(() => {
    if (selectedEventId && filterEvent !== selectedEventId.toString()) {
      setFilterEvent(selectedEventId.toString());
    }
  }, [selectedEventId, filterEvent]);

  useEffect(() => {
    let isCancelled = false;

    const loadSelectedEvent = async () => {
      if (filterEvent === "All") {
        setSelectedEventDetail(null);
        return;
      }

      setLoadingSelectedEvent(true);
      try {
        const detail = await eventManagementService.getFunctionById(Number(filterEvent));
        if (!isCancelled) {
          setSelectedEventDetail(detail);
        }
      } catch {
        if (!isCancelled) {
          setSelectedEventDetail(null);
        }
      } finally {
        if (!isCancelled) {
          setLoadingSelectedEvent(false);
        }
      }
    };

    loadSelectedEvent();

    return () => {
      isCancelled = true;
    };
  }, [filterEvent]);

  const handleReviewApplication = async (applicationId: number, approve: boolean) => {
    setReviewingId(applicationId);
    try {
      const payload: EventReviewPayload = { approve };
      await eventManagementService.reviewVolunteerApplication(applicationId, payload);
      await loadVolunteers();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to review application.");
    } finally {
      setReviewingId(null);
    }
  };

  const selectedEvent = filterEvent === "All"
    ? null
    : events.find((event) => event.id.toString() === filterEvent) ?? null;

  const selectedEventActivitiesCount = selectedEventDetail?.activities.length ?? selectedEvent?.activitiesCount ?? 0;
  const selectedEventSetupLabel = selectedEvent
    ? selectedEvent.registrationRequired
      ? selectedEventActivitiesCount > 0
        ? "Registration + Activities"
        : "Registration Only"
      : selectedEventActivitiesCount > 0
        ? "Activities Only"
        : "No Registration / No Activities"
    : null;

  const selectedEventSetupClassName = selectedEvent
    ? selectedEvent.registrationRequired
      ? selectedEventActivitiesCount > 0
        ? "bg-indigo-100 text-indigo-700 border-indigo-200"
        : "bg-blue-100 text-blue-700 border-blue-200"
      : selectedEventActivitiesCount > 0
        ? "bg-violet-100 text-violet-700 border-violet-200"
        : "bg-gray-100 text-gray-700 border-gray-200"
    : "bg-gray-100 text-gray-700 border-gray-200";

  const canCreateRoleForSelectedEvent = !!selectedEventDetail && selectedEventDetail.activities.length > 0;

  const handleEventFilterChange = (nextValue: string) => {
    setFilterEvent(nextValue);
    onSelectEvent?.(nextValue === "All" ? null : Number(nextValue));
  };

  const handleRoleCreated = async () => {
    await loadVolunteers();
    if (selectedEvent) {
      try {
        const detail = await eventManagementService.getFunctionById(selectedEvent.id);
        setSelectedEventDetail(detail);
      } catch {
        // no-op
      }
    }
    setShowAddRoleModal(false);
  };

  // Filter
  const filtered = volunteers.filter((vol) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      vol.roleName.toLowerCase().includes(q) ||
      vol.eventName.toLowerCase().includes(q) ||
      vol.activityName.toLowerCase().includes(q);
    const matchEvent = filterEvent === "All" || vol.eventId.toString() === filterEvent;
    const matchStatus = filterStatus === "All" || vol.status === filterStatus;
    return matchSearch && matchEvent && matchStatus;
  });

  // Group by event
  const groupedByEvent: EventGroup[] = filtered.reduce<EventGroup[]>((groups, vol) => {
    const existing = groups.find((g) => g.eventId === vol.eventId);
    if (existing) {
      existing.opportunities.push(vol);
    } else {
      groups.push({ eventId: vol.eventId, eventName: vol.eventName, opportunities: [vol] });
    }
    return groups;
  }, []);

  // Global stats
  const totalRoles = volunteers.length;
  const openRoles = volunteers.filter((v) => v.status === "Open").length;
  const totalNeeded = volunteers.reduce((a, v) => a + v.neededCount, 0);
  const totalConfirmed = volunteers.reduce((a, v) => a + v.confirmedCount, 0);
  const pendingApplications = volunteers.reduce(
    (a, v) => a + (v.applications?.filter((app) => app.status === "Pending").length ?? 0),
    0
  );

  const eventSidebarItems = events
    .map((eventItem) => {
      const opportunities = volunteers.filter((vol) => vol.eventId === eventItem.id);
      const roles = opportunities.length;
      const needed = opportunities.reduce((sum, vol) => sum + vol.neededCount, 0);
      const confirmed = opportunities.reduce((sum, vol) => sum + vol.confirmedCount, 0);
      const pending = opportunities.reduce(
        (sum, vol) => sum + (vol.applications?.filter((app) => app.status === "Pending").length ?? 0),
        0
      );

      return {
        eventId: eventItem.id,
        eventName: eventItem.name,
        roles,
        needed,
        confirmed,
        pending,
        fillPercent: needed > 0 ? Math.round((confirmed / needed) * 100) : 0,
      };
    })
    .sort((a, b) => {
      if (b.roles !== a.roles) return b.roles - a.roles;
      return a.eventName.localeCompare(b.eventName);
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-foreground">Volunteers Management</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Volunteer roles grouped by event — track fill rates and review applications
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "Total Roles", value: totalRoles, color: "text-violet-600" },
          { label: "Open Roles", value: openRoles, color: "text-green-600" },
          { label: "Positions Needed", value: totalNeeded, color: "text-blue-600" },
          { label: "Confirmed", value: totalConfirmed, color: "text-emerald-600" },
          { label: "Pending Apps", value: pendingApplications, color: "text-amber-600" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 text-center">
              <div className={`text-3xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Overall fill bar */}
      {totalNeeded > 0 && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-green-800 flex items-center gap-2">
              <HandHeart className="h-4 w-4" /> Overall Volunteer Fill Rate
            </span>
            <span className="text-sm font-bold text-green-700">
              {totalConfirmed}/{totalNeeded} filled ({Math.round((totalConfirmed / totalNeeded) * 100)}%)
            </span>
          </div>
          <div className="h-3 bg-green-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all"
              style={{ width: `${Math.min(100, (totalConfirmed / totalNeeded) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Selected Event Context */}
      {selectedEvent && (
        <Card className="border-violet-200 bg-gradient-to-r from-violet-50 to-purple-50">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-foreground">Selected Event: {selectedEvent.name}</p>
                  <Badge className={cn("text-xs", selectedEventSetupClassName)}>{selectedEventSetupLabel}</Badge>
                  {selectedEvent.registrationRequired && (
                    <Badge variant="outline" className="text-xs">
                      {selectedEvent.currentAttendees}/{selectedEvent.maxAttendees > 0 ? selectedEvent.maxAttendees : "∞"} registrations
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {selectedEventActivitiesCount > 0
                    ? `This event has ${selectedEventActivitiesCount} activit${selectedEventActivitiesCount === 1 ? "y" : "ies"}.`
                    : "This event has no activities yet. Add an activity first, then assign volunteer roles."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onManageActivities && (
                  <Button
                    variant="outline"
                    className="border-violet-300 text-violet-700 hover:bg-violet-100"
                    onClick={() => onManageActivities(selectedEvent.id)}
                  >
                    Manage Activities
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
                <Button
                  className="bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => setShowAddRoleModal(true)}
                  disabled={!canCreateRoleForSelectedEvent || loadingSelectedEvent}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Volunteer Role
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => handleEventFilterChange("All")}
                >
                  Show All Events
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search roles, events or activities..."
            className="w-full h-10 pl-10 pr-4 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
          />
        </div>
        <select
          value={filterEvent}
          onChange={(e) => handleEventFilterChange(e.target.value)}
          className="h-10 px-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
        >
          <option value="All">All Events</option>
          {events.map((e) => (
            <option key={e.id} value={e.id.toString()}>{e.name}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-10 px-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
        >
          <option value="All">All Status</option>
          <option value="Open">Open</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-4 items-start">
        <Card className="xl:sticky xl:top-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Volunteers by Event</CardTitle>
            <p className="text-xs text-muted-foreground">Quickly switch events and track role fill progress.</p>
          </CardHeader>
          <CardContent className="pt-0 space-y-2 max-h-[65vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => handleEventFilterChange("All")}
              className={cn(
                "w-full text-left rounded-lg border px-3 py-2.5 transition-colors",
                filterEvent === "All"
                  ? "border-violet-300 bg-violet-50"
                  : "border-border hover:border-violet-200 hover:bg-violet-50/50"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">All Events</span>
                <Badge variant="outline" className="text-xs">{totalRoles} roles</Badge>
              </div>
            </button>

            {eventSidebarItems.map((item) => (
              <button
                key={item.eventId}
                type="button"
                onClick={() => handleEventFilterChange(item.eventId.toString())}
                className={cn(
                  "w-full text-left rounded-lg border px-3 py-2.5 transition-colors",
                  filterEvent === item.eventId.toString()
                    ? "border-violet-300 bg-violet-50"
                    : "border-border hover:border-violet-200 hover:bg-violet-50/50"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground truncate">{item.eventName}</span>
                  <span className="text-xs text-muted-foreground">{item.roles}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1 h-1.5 bg-green-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                      style={{ width: `${Math.min(100, item.fillPercent)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-green-700">
                    {item.confirmed}/{item.needed || 0}
                  </span>
                </div>
                {item.pending > 0 && (
                  <Badge className="mt-2 bg-amber-100 text-amber-700 text-[11px]">
                    {item.pending} pending
                  </Badge>
                )}
              </button>
            ))}
          </CardContent>
        </Card>

        <div>
          {/* Content */}
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
            </div>
          ) : groupedByEvent.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-10 text-center">
                <HandHeart className="h-14 w-14 mx-auto text-muted-foreground/40 mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No Volunteer Opportunities</h3>
                <p className="text-sm text-muted-foreground">
                  {selectedEvent
                    ? selectedEventActivitiesCount > 0
                      ? "No volunteer roles are assigned for this event yet."
                      : "This event has no activities. Add an activity first before creating volunteer roles."
                    : searchQuery || filterEvent !== "All" || filterStatus !== "All"
                      ? "Try adjusting your filters"
                      : "Add volunteer roles to activities to see them here"}
                </p>
                {selectedEvent && (
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                    {onManageActivities && (
                      <Button
                        variant="outline"
                        className="border-violet-300 text-violet-700 hover:bg-violet-50"
                        onClick={() => onManageActivities(selectedEvent.id)}
                      >
                        Manage Activities
                      </Button>
                    )}
                    <Button
                      className="bg-green-600 hover:bg-green-700 text-white"
                      onClick={() => setShowAddRoleModal(true)}
                      disabled={!canCreateRoleForSelectedEvent}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Volunteer Role
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {groupedByEvent.map((group) => {
                const grpNeeded = group.opportunities.reduce((s, v) => s + v.neededCount, 0);
                const grpConfirmed = group.opportunities.reduce((s, v) => s + v.confirmedCount, 0);
                const grpPct = grpNeeded > 0 ? Math.round((grpConfirmed / grpNeeded) * 100) : 0;
                const isEventExpanded = expandedEvent === null || expandedEvent === group.eventId;

                return (
                  <Card key={group.eventId} className="overflow-hidden">
                    {/* Event header */}
                    <CardHeader
                      className="cursor-pointer hover:bg-muted/40 transition-colors p-4"
                      onClick={() =>
                        setExpandedEvent(expandedEvent === group.eventId ? null : group.eventId)
                      }
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                            <PartyPopper size={16} className="text-white" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="text-base truncate">{group.eventName}</CardTitle>
                            <p className="text-xs text-muted-foreground">
                              {group.opportunities.length} volunteer role{group.opportunities.length !== 1 ? "s" : ""} ·{" "}
                              {grpConfirmed}/{grpNeeded} filled
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          {onManageActivities && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs hidden sm:flex"
                              onClick={(e) => {
                                e.stopPropagation();
                                onManageActivities(group.eventId);
                              }}
                            >
                              Manage Activities
                            </Button>
                          )}
                          {/* Mini fill bar */}
                          <div className="hidden sm:flex items-center gap-2">
                            <div className="w-24 h-2 bg-green-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                                style={{ width: `${Math.min(100, grpPct)}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-green-700 w-10">{grpPct}%</span>
                          </div>
                          {isEventExpanded ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      </div>

                      {/* Event-level fill bar (mobile) */}
                      <div className="mt-3 h-1.5 bg-green-100 rounded-full overflow-hidden sm:hidden">
                        <div
                          className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                          style={{ width: `${Math.min(100, grpPct)}%` }}
                        />
                      </div>
                    </CardHeader>

                    {/* Roles list */}
                    {isEventExpanded && (
                      <CardContent className="p-0">
                        {/* Group by activity */}
                        {(() => {
                          const byActivity: Record<string, { name: string; roles: VolunteerOpportunity[] }> = {};
                          group.opportunities.forEach((vol) => {
                            const key = vol.activityId.toString();
                            if (!byActivity[key]) {
                              byActivity[key] = { name: vol.activityName, roles: [] };
                            }
                            byActivity[key].roles.push(vol);
                          });

                          return Object.entries(byActivity).map(([actKey, actGroup]) => (
                            <div key={actKey} className="border-t border-border">
                              {/* Activity sub-header */}
                              <div className="px-4 py-2.5 bg-muted/30 flex items-center gap-2">
                                <CalendarDays size={13} className="text-violet-500" />
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                  {actGroup.name}
                                </span>
                              </div>

                              {/* Role cards */}
                              <div className="divide-y divide-border">
                                {actGroup.roles.map((opportunity) => {
                                  const isFull = opportunity.confirmedCount >= opportunity.neededCount;
                                  const fillPct =
                                    opportunity.neededCount > 0
                                      ? Math.round((opportunity.confirmedCount / opportunity.neededCount) * 100)
                                      : 0;
                                  const RoleIcon = getRoleIcon(opportunity.roleName);
                                  const isExpanded = expandedOpportunity === opportunity.id;
                                  const pendingApps =
                                    opportunity.applications?.filter((a) => a.status === "Pending").length ?? 0;

                                  return (
                                    <div key={opportunity.id}>
                                      {/* Role row */}
                                      <div
                                        className="px-4 py-3 cursor-pointer hover:bg-muted/20 transition-colors"
                                        onClick={() =>
                                          setExpandedOpportunity(isExpanded ? null : opportunity.id)
                                        }
                                      >
                                        <div className="flex items-center justify-between gap-3">
                                          <div className="flex items-center gap-3 min-w-0">
                                            <div
                                              className={cn(
                                                "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                                                isFull ? "bg-emerald-100" : "bg-green-100"
                                              )}
                                            >
                                              <RoleIcon
                                                size={15}
                                                className={isFull ? "text-emerald-600" : "text-green-600"}
                                              />
                                            </div>
                                            <div className="min-w-0">
                                              <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-medium text-sm text-foreground">
                                                  {opportunity.roleName}
                                                </span>
                                                <Badge
                                                  className={cn(
                                                    "text-xs",
                                                    statusColors[opportunity.status] ?? "bg-gray-100"
                                                  )}
                                                >
                                                  {opportunity.status}
                                                </Badge>
                                                {pendingApps > 0 && (
                                                  <Badge className="bg-amber-100 text-amber-700 text-xs">
                                                    {pendingApps} pending
                                                  </Badge>
                                                )}
                                              </div>
                                              {opportunity.notes && (
                                                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                                  {opportunity.notes}
                                                </p>
                                              )}
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-3 flex-shrink-0">
                                            {/* Fill rate */}
                                            <div className="hidden sm:flex items-center gap-2">
                                              <div className="w-20 h-1.5 bg-green-100 rounded-full overflow-hidden">
                                                <div
                                                  className={cn(
                                                    "h-full rounded-full",
                                                    isFull
                                                      ? "bg-emerald-500"
                                                      : "bg-gradient-to-r from-green-400 to-green-600"
                                                  )}
                                                  style={{ width: `${Math.min(100, fillPct)}%` }}
                                                />
                                              </div>
                                              <span
                                                className={cn(
                                                  "text-xs font-bold w-12 text-right",
                                                  isFull ? "text-emerald-700" : "text-green-700"
                                                )}
                                              >
                                                {opportunity.confirmedCount}/{opportunity.neededCount}
                                              </span>
                                            </div>
                                            <UserCheck
                                              size={14}
                                              className={isFull ? "text-emerald-500" : "text-muted-foreground"}
                                            />
                                            {isExpanded ? (
                                              <ChevronUp size={14} className="text-muted-foreground" />
                                            ) : (
                                              <ChevronDown size={14} className="text-muted-foreground" />
                                            )}
                                          </div>
                                        </div>

                                        {/* Mobile fill bar */}
                                        <div className="mt-2 flex items-center gap-2 sm:hidden">
                                          <div className="flex-1 h-1.5 bg-green-100 rounded-full overflow-hidden">
                                            <div
                                              className={cn(
                                                "h-full rounded-full",
                                                isFull ? "bg-emerald-500" : "bg-green-500"
                                              )}
                                              style={{ width: `${Math.min(100, fillPct)}%` }}
                                            />
                                          </div>
                                          <span className="text-xs font-semibold text-green-700">
                                            {opportunity.confirmedCount}/{opportunity.neededCount}
                                          </span>
                                        </div>
                                      </div>

                                      {/* Expanded — Applications */}
                                      {isExpanded && (
                                        <div className="px-4 pb-4 pt-1 bg-muted/10">
                                          <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
                                            <Users size={12} /> Applications
                                          </h5>

                                          {!opportunity.applications || opportunity.applications.length === 0 ? (
                                            <div className="text-center py-5 text-muted-foreground">
                                              <User size={28} className="mx-auto mb-2 opacity-40" />
                                              <p className="text-sm">No applications yet</p>
                                              <p className="text-xs mt-0.5">
                                                Students can apply from the public events page
                                              </p>
                                            </div>
                                          ) : (
                                            <div className="space-y-2">
                                              {opportunity.applications.map((application) => (
                                                <div
                                                  key={application.id}
                                                  className="flex items-center justify-between p-3 bg-background rounded-lg border border-border"
                                                >
                                                  <div className="flex items-center gap-3 min-w-0">
                                                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                                                      {application.userName.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                      <div className="font-medium text-sm text-foreground">
                                                        {application.userName}
                                                      </div>
                                                      <div className="text-xs text-muted-foreground truncate">
                                                        {application.studentId || application.userEmail}
                                                      </div>
                                                      {application.notes && (
                                                        <div className="text-xs text-muted-foreground italic mt-0.5 truncate">
                                                          "{application.notes}"
                                                        </div>
                                                      )}
                                                    </div>
                                                  </div>

                                                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                                                    {application.status === "Pending" ? (
                                                      <>
                                                        <Button
                                                          size="sm"
                                                          variant="outline"
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleReviewApplication(application.id, false);
                                                          }}
                                                          disabled={reviewingId === application.id}
                                                          className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                                                        >
                                                          {reviewingId === application.id ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                          ) : (
                                                            <XCircle className="h-4 w-4" />
                                                          )}
                                                        </Button>
                                                        <Button
                                                          size="sm"
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleReviewApplication(application.id, true);
                                                          }}
                                                          disabled={reviewingId === application.id}
                                                          className="bg-green-600 hover:bg-green-700 text-white h-8 px-3"
                                                        >
                                                          {reviewingId === application.id ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                          ) : (
                                                            <>
                                                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                                              Approve
                                                            </>
                                                          )}
                                                        </Button>
                                                      </>
                                                    ) : (
                                                      <Badge
                                                        className={
                                                          appStatusColors[application.status] ?? "bg-gray-100"
                                                        }
                                                      >
                                                        {application.status === "Approved" && (
                                                          <CheckCircle2 className="h-3 w-3 mr-1" />
                                                        )}
                                                        {application.status === "Rejected" && (
                                                          <XCircle className="h-3 w-3 mr-1" />
                                                        )}
                                                        {application.status}
                                                      </Badge>
                                                    )}
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ));
                        })()}
                      </CardContent>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showAddRoleModal && selectedEvent && selectedEventDetail && (
        <QuickAddVolunteerRoleModal
          eventName={selectedEvent.name}
          activities={selectedEventDetail.activities}
          onClose={() => setShowAddRoleModal(false)}
          onCreated={handleRoleCreated}
        />
      )}
    </div>
  );
};

interface QuickAddVolunteerRoleModalProps {
  eventName: string;
  activities: EventActivity[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}

const QuickAddVolunteerRoleModal = ({
  eventName,
  activities,
  onClose,
  onCreated,
}: QuickAddVolunteerRoleModalProps) => {
  const [activityId, setActivityId] = useState(activities[0]?.id.toString() ?? "");
  const [roleName, setRoleName] = useState("");
  const [neededCount, setNeededCount] = useState("1");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!activityId) {
      setError("Select an activity first.");
      return;
    }

    if (!roleName.trim()) {
      setError("Role name is required.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await eventManagementService.addVolunteerOpportunity(Number(activityId), {
        roleName: roleName.trim(),
        notes: notes.trim(),
        neededCount: Math.max(1, Number(neededCount) || 1),
      });
      await onCreated();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create volunteer role.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Add Volunteer Role</h3>
            <p className="text-xs text-green-100 mt-0.5">{eventName}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/20 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-foreground">Activity *</label>
            <select
              value={activityId}
              onChange={(e) => setActivityId(e.target.value)}
              className="mt-1.5 w-full h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {activities.map((activity) => (
                <option key={activity.id} value={activity.id.toString()}>
                  {activity.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Role Name *</label>
            <input
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g., Stage Setup, Coordination"
              className="mt-1.5 w-full h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Needed Count</label>
            <input
              type="number"
              min="1"
              value={neededCount}
              onChange={(e) => setNeededCount(e.target.value)}
              className="mt-1.5 w-full h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional details for volunteers"
              className="mt-1.5 w-full border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={saving || !activityId || !roleName.trim()}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              {saving ? "Saving..." : "Add Role"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VolunteersPage;
