import { useState } from "react";
import {
  PartyPopper, CalendarDays, LayoutDashboard, Users, Clock, Star,
  UserCheck, HandHeart, ChevronDown, ChevronUp, MapPin, Play,
  Users2, User, Image, Loader2
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "../../../utils/cn";
import eventManagementService from "../../../services/eventManagementService";
import type { EventDashboardStats, EventFunctionListItem, EventFunctionDetail } from "../../../types/eventManagement";

interface StatCardProps {
  title: string;
  value: number;
  icon: typeof PartyPopper;
  gradient?: string;
}

const StatCard = ({ title, value, icon: Icon, gradient = "from-violet-500 to-purple-600" }: StatCardProps) => (
  <Card className="hover:shadow-lg transition-shadow duration-200">
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <h3 className="text-3xl font-bold text-foreground mt-2">{value}</h3>
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
          <Icon className="text-white" size={24} />
        </div>
      </div>
    </CardContent>
  </Card>
);

const statusColors: Record<string, string> = {
  Open: "bg-green-100 text-green-700 border-green-200",
  Planning: "bg-blue-100 text-blue-700 border-blue-200",
  Closed: "bg-gray-100 text-gray-700 border-gray-200",
  Completed: "bg-violet-100 text-violet-700 border-violet-200",
  Cancelled: "bg-red-100 text-red-700 border-red-200",
};

const categoryDot: Record<string, string> = {
  Academic: "bg-blue-500",
  Cultural: "bg-pink-500",
  Sports: "bg-green-500",
  Club: "bg-violet-500",
  Workshops: "bg-amber-500",
  Social: "bg-teal-500",
  Career: "bg-indigo-500",
  Other: "bg-gray-500",
};

interface EventDetailPanelProps {
  event: EventFunctionListItem;
  onViewActivities: (eventId: number) => void;
  onViewVolunteers: (eventId: number) => void;
}

const EventDetailPanel = ({ event, onViewActivities, onViewVolunteers }: EventDetailPanelProps) => {
  const [detail, setDetail] = useState<EventFunctionDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleExpand = async () => {
    if (!expanded && !detail) {
      setLoading(true);
      try {
        const data = await eventManagementService.getFunctionById(event.id);
        setDetail(data);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    }
    setExpanded((prev) => !prev);
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const formatTime = (d: string) =>
    new Date(d).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  const groupCount = detail?.activities.filter((a) => a.activityType === "Group").length ?? 0;
  const soloCount = detail?.activities.filter((a) => a.activityType === "Single").length ?? 0;
  const totalVolNeeded = detail?.activities.reduce(
    (sum, a) => sum + a.volunteerOpportunities.reduce((s, v) => s + v.neededCount, 0), 0
  ) ?? 0;
  const totalVolConfirmed = detail?.activities.reduce(
    (sum, a) => sum + a.volunteerOpportunities.reduce((s, v) => s + v.confirmedCount, 0), 0
  ) ?? 0;

  const setupLabel = event.registrationRequired
    ? event.activitiesCount > 0
      ? "Registration + Activities"
      : "Registration Only"
    : event.activitiesCount > 0
      ? "Activities Only"
      : "No Registration / No Activities";

  const setupClassName = event.registrationRequired
    ? event.activitiesCount > 0
      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
      : "bg-blue-50 text-blue-700 border-blue-200"
    : event.activitiesCount > 0
      ? "bg-violet-50 text-violet-700 border-violet-200"
      : "bg-gray-100 text-gray-600 border-gray-200";

  return (
    <div className="border border-border rounded-xl overflow-hidden bg-card hover:shadow-md transition-shadow duration-200">
      {/* Main row */}
      <div className="flex flex-col md:flex-row">
        {/* Image / placeholder */}
        <div className="md:w-44 h-28 md:h-auto bg-muted relative flex-shrink-0">
          {event.thumbnailUrl || event.imageUrl ? (
            <img
              src={event.thumbnailUrl || event.imageUrl}
              alt={event.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-100 to-purple-100">
              <Image className="text-violet-400" size={28} />
            </div>
          )}
          {event.isFeatured && (
            <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Star size={9} /> Featured
            </div>
          )}
          <div
            className={`absolute top-2 right-2 w-2.5 h-2.5 rounded-full ${categoryDot[event.category] ?? "bg-gray-400"}`}
            title={event.category}
          />
        </div>

        {/* Content */}
        <div className="flex-1 p-4">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-semibold text-foreground">{event.name}</h4>
                <Badge className={statusColors[event.status] ?? "bg-gray-100 text-gray-700"}>
                  {event.status}
                </Badge>
                <Badge variant="outline" className="text-xs">{event.category}</Badge>
              </div>

              <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <CalendarDays size={12} /> {formatDate(event.eventDate)} at {formatTime(event.eventDate)}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin size={12} /> {event.venue}
                </span>
              </div>

              {/* Quick stats row */}
              <div className="flex flex-wrap gap-3 mt-3">
                <span className="flex items-center gap-1.5 text-xs bg-violet-50 text-violet-700 border border-violet-200 px-2.5 py-1 rounded-full">
                  <LayoutDashboard size={11} /> {event.activitiesCount} activit{event.activitiesCount === 1 ? "y" : "ies"}
                </span>
                {event.registrationRequired && (
                  <span className="flex items-center gap-1.5 text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full">
                    <Users size={11} /> {event.currentAttendees}/{event.maxAttendees === 0 ? "∞" : event.maxAttendees} registered
                  </span>
                )}
                {!event.isPublic && (
                  <span className="text-xs bg-gray-100 text-gray-600 border border-gray-200 px-2.5 py-1 rounded-full">
                    Private
                  </span>
                )}
                <span className={cn("text-xs border px-2.5 py-1 rounded-full", setupClassName)}>
                  {setupLabel}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onViewActivities(event.id)}
                className="text-xs h-8"
              >
                <Play size={12} className="mr-1" /> Manage Activities
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onViewVolunteers(event.id)}
                className="text-xs h-8 border-green-200 text-green-700 hover:bg-green-50"
              >
                <HandHeart size={12} className="mr-1" /> Manage Volunteers
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleExpand}
                className="h-8 w-8 p-0"
              >
                {loading ? (
                  <Loader2 size={14} className="animate-spin text-muted-foreground" />
                ) : expanded ? (
                  <ChevronUp size={16} className="text-muted-foreground" />
                ) : (
                  <ChevronDown size={16} className="text-muted-foreground" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && detail && (
        <div className="border-t border-border bg-muted/20 px-4 py-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Activities breakdown */}
            <div>
              <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Activities Breakdown
              </h5>
              {detail.activities.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activities added yet.</p>
              ) : (
                <div className="space-y-2">
                  {/* Summary pills */}
                  <div className="flex gap-3 mb-2">
                    <div className="flex items-center gap-1.5 text-sm bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-lg">
                      <Users2 size={13} /> {groupCount} Group
                    </div>
                    <div className="flex items-center gap-1.5 text-sm bg-purple-50 text-purple-700 border border-purple-200 px-3 py-1.5 rounded-lg">
                      <User size={13} /> {soloCount} Individual
                    </div>
                  </div>
                  {/* Activity list */}
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {detail.activities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-background border border-border text-sm"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {act.activityType === "Group" ? (
                            <Users2 size={13} className="text-blue-500 flex-shrink-0" />
                          ) : (
                            <User size={13} className="text-purple-500 flex-shrink-0" />
                          )}
                          <span className="truncate font-medium text-foreground">{act.name}</span>
                          <Badge variant="outline" className="text-xs flex-shrink-0">{act.category}</Badge>
                        </div>
                        <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                          {act.currentParticipants}/{act.maxParticipants || "∞"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Volunteer breakdown */}
            <div>
              <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <HandHeart size={12} className="text-green-600" /> Volunteer Status
              </h5>
              {totalVolNeeded === 0 ? (
                <p className="text-sm text-muted-foreground">No volunteer roles defined.</p>
              ) : (
                <>
                  {/* Overall bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-muted-foreground">Overall fill rate</span>
                      <span className="font-semibold text-foreground">
                        {totalVolConfirmed}/{totalVolNeeded} ({Math.round((totalVolConfirmed / totalVolNeeded) * 100)}%)
                      </span>
                    </div>
                    <div className="h-2 bg-green-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                        style={{ width: `${Math.min(100, (totalVolConfirmed / totalVolNeeded) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Per-activity volunteer roles */}
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {detail.activities.map((act) =>
                      act.volunteerOpportunities.map((vol) => {
                        const full = vol.confirmedCount >= vol.neededCount;
                        return (
                          <div
                            key={vol.id}
                            className="flex items-center justify-between p-2 rounded-lg bg-background border border-border text-sm"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <HandHeart size={12} className={full ? "text-emerald-600" : "text-green-500"} />
                              <span className="font-medium truncate">{vol.roleName}</span>
                              <span className="text-xs text-muted-foreground truncate">· {act.name}</span>
                            </div>
                            <span className={cn(
                              "text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ml-2",
                              full ? "bg-emerald-100 text-emerald-700" : "bg-green-100 text-green-700"
                            )}>
                              {vol.confirmedCount}/{vol.neededCount}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface DashboardOverviewProps {
  stats: EventDashboardStats | null;
  functions: EventFunctionListItem[];
  loading: boolean;
  onViewActivities: (eventId: number) => void;
  onViewVolunteers: (eventId: number) => void;
}

export const DashboardOverview = ({ stats, functions, loading, onViewActivities, onViewVolunteers }: DashboardOverviewProps) => {
  if (loading) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          <div className="animate-pulse">Loading event dashboard...</div>
        </CardContent>
      </Card>
    );
  }

  const upcomingEvents = functions.filter(
    (f) => new Date(f.eventDate) > new Date() && f.status !== "Cancelled"
  );

  return (
    <div className="space-y-6">
      {/* Primary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Events" value={stats?.totalFunctions ?? 0} icon={PartyPopper} gradient="from-violet-500 to-purple-600" />
        <StatCard title="Upcoming Events" value={stats?.upcomingFunctions ?? 0} icon={CalendarDays} gradient="from-blue-500 to-cyan-600" />
        <StatCard title="Total Registrations" value={stats?.totalRegistrations ?? 0} icon={UserCheck} gradient="from-green-500 to-emerald-600" />
        <StatCard title="Pending Requests" value={stats?.pendingMemberRequests ?? 0} icon={Clock} gradient="from-amber-500 to-orange-600" />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Activities" value={stats?.totalActivities ?? 0} icon={LayoutDashboard} gradient="from-indigo-500 to-blue-600" />
        <StatCard title="Open Volunteer Roles" value={stats?.openVolunteerRoles ?? 0} icon={HandHeart} gradient="from-teal-500 to-cyan-600" />
        <StatCard title="Featured Events" value={stats?.featuredEvents ?? 0} icon={Star} gradient="from-yellow-500 to-amber-600" />
      </div>

      {/* Upcoming Events Highlight */}
      {upcomingEvents.length > 0 && (
        <div className="bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <CalendarDays size={16} className="text-violet-600" />
            <span className="font-semibold text-violet-800 text-sm">
              {upcomingEvents.length} Upcoming Event{upcomingEvents.length !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {upcomingEvents.slice(0, 4).map((e) => (
              <span key={e.id} className="text-xs bg-white border border-violet-200 text-violet-700 px-3 py-1.5 rounded-full font-medium">
                {e.name} · {new Date(e.eventDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
            ))}
            {upcomingEvents.length > 4 && (
              <span className="text-xs bg-violet-100 text-violet-600 px-3 py-1.5 rounded-full">
                +{upcomingEvents.length - 4} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* All Events — event-wise breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PartyPopper className="text-violet-600" size={20} />
            All Events
          </CardTitle>
          <CardDescription>
            Click <ChevronDown className="inline h-3.5 w-3.5" /> on any event to see its activities and volunteer breakdown
          </CardDescription>
        </CardHeader>
        <CardContent>
          {functions.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <PartyPopper className="text-muted-foreground" size={28} />
              </div>
              <p className="text-sm text-muted-foreground">No events created yet.</p>
              <p className="text-xs text-muted-foreground mt-1">Create your first event to start managing activities!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {functions.map((item) => (
                <EventDetailPanel
                  key={item.id}
                  event={item}
                  onViewActivities={onViewActivities}
                  onViewVolunteers={onViewVolunteers}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
