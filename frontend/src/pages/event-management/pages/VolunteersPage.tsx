import { useState, useEffect } from "react";
import {
  Users, Search, Filter, CheckCircle2, XCircle, Clock,
  CalendarDays, MapPin, User, UserCheck, Loader2, HandHeart
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "../../../utils/cn";
import eventManagementService from "../../../services/eventManagementService";
import type { EventFunctionListItem } from "../../../types/eventManagement";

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
}

const statusColors = {
  Open: "bg-green-100 text-green-700 border-green-200",
  Closed: "bg-gray-100 text-gray-700 border-gray-200",
  Full: "bg-blue-100 text-blue-700 border-blue-200",
};

const applicationStatusColors = {
  Pending: "bg-yellow-100 text-yellow-700",
  Approved: "bg-green-100 text-green-700",
  Rejected: "bg-red-100 text-red-700",
};

export const VolunteersPage = ({ events }: VolunteersPageProps) => {
  const [volunteers, setVolunteers] = useState<VolunteerOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterEvent, setFilterEvent] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [expandedOpportunity, setExpandedOpportunity] = useState<number | null>(null);
  const [reviewingId, setReviewingId] = useState<number | null>(null);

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

  const handleReviewApplication = async (applicationId: number, approve: boolean) => {
    setReviewingId(applicationId);
    try {
      await eventManagementService.reviewVolunteerApplication(applicationId, approve);
      await loadVolunteers();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to review application.");
    } finally {
      setReviewingId(null);
    }
  };

  const filteredVolunteers = volunteers.filter((vol) => {
    const matchesSearch =
      vol.roleName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vol.eventName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vol.activityName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesEvent =
      filterEvent === "All" || vol.eventId.toString() === filterEvent;
    const matchesStatus = filterStatus === "All" || vol.status === filterStatus;
    return matchesSearch && matchesEvent && matchesStatus;
  });

  const totalRoles = volunteers.length;
  const openRoles = volunteers.filter((v) => v.status === "Open").length;
  const totalNeeded = volunteers.reduce((acc, v) => acc + v.neededCount, 0);
  const totalConfirmed = volunteers.reduce((acc, v) => acc + v.confirmedCount, 0);
  const pendingApplications = volunteers.reduce(
    (acc, v) => acc + (v.applications?.filter((a) => a.status === "Pending").length || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-foreground">Volunteers Management</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Manage volunteer opportunities and applications across all events
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-violet-600">{totalRoles}</div>
            <div className="text-sm text-muted-foreground">Total Roles</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-green-600">{openRoles}</div>
            <div className="text-sm text-muted-foreground">Open Roles</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">{totalNeeded}</div>
            <div className="text-sm text-muted-foreground">Positions Needed</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-emerald-600">{totalConfirmed}</div>
            <div className="text-sm text-muted-foreground">Confirmed</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-amber-600">{pendingApplications}</div>
            <div className="text-sm text-muted-foreground">Pending Applications</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search roles, events or activities..."
            className="w-full h-10 pl-10 pr-4 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>
        <select
          value={filterEvent}
          onChange={(e) => setFilterEvent(e.target.value)}
          className="h-10 px-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="All">All Events</option>
          {events.map((event) => (
            <option key={event.id} value={event.id.toString()}>
              {event.name}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-10 px-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="All">All Status</option>
          <option value="Open">Open</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      {/* Volunteers List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
        </div>
      ) : filteredVolunteers.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center">
            <HandHeart className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              No Volunteer Opportunities
            </h3>
            <p className="text-muted-foreground">
              {searchQuery || filterEvent !== "All" || filterStatus !== "All"
                ? "Try adjusting your filters"
                : "Volunteer opportunities will appear here when you add them to activities"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredVolunteers.map((opportunity) => (
            <Card
              key={opportunity.id}
              className={cn(
                "transition-all duration-200",
                expandedOpportunity === opportunity.id && "ring-2 ring-violet-300"
              )}
            >
              <CardContent className="p-0">
                {/* Opportunity Header */}
                <div
                  className="p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() =>
                    setExpandedOpportunity(
                      expandedOpportunity === opportunity.id ? null : opportunity.id
                    )
                  }
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-green-100 text-green-600">
                          <HandHeart className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground">{opportunity.roleName}</h4>
                          <p className="text-sm text-muted-foreground">
                            {opportunity.activityName} • {opportunity.eventName}
                          </p>
                        </div>
                      </div>

                      {opportunity.notes && (
                        <p className="text-sm text-muted-foreground mb-2 ml-12">
                          {opportunity.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2 ml-12">
                        <Badge className={statusColors[opportunity.status as keyof typeof statusColors] || "bg-gray-100"}>
                          {opportunity.status}
                        </Badge>
                        <Badge variant="outline">
                          <UserCheck className="h-3 w-3 mr-1" />
                          {opportunity.confirmedCount}/{opportunity.neededCount} filled
                        </Badge>
                        {opportunity.applications && opportunity.applications.length > 0 && (
                          <Badge className="bg-amber-100 text-amber-700">
                            {opportunity.applications.filter((a) => a.status === "Pending").length}{" "}
                            pending
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Progress indicator */}
                    <div className="text-right">
                      <div className="text-2xl font-bold text-violet-600">
                        {Math.round((opportunity.confirmedCount / opportunity.neededCount) * 100)}%
                      </div>
                      <div className="text-xs text-muted-foreground">filled</div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3 ml-12 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-purple-500 transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          (opportunity.confirmedCount / opportunity.neededCount) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Expanded - Applications */}
                {expandedOpportunity === opportunity.id && (
                  <div className="border-t border-border p-4 bg-muted/30">
                    <h5 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                      <Users className="h-4 w-4 text-violet-600" />
                      Applications
                    </h5>

                    {opportunity.applications && opportunity.applications.length > 0 ? (
                      <div className="space-y-3">
                        {opportunity.applications.map((application) => (
                          <div
                            key={application.id}
                            className="flex items-center justify-between p-3 bg-background rounded-lg border border-border"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                                {application.userName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-medium text-foreground">
                                  {application.userName}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {application.studentId || application.userEmail}
                                </div>
                                {application.notes && (
                                  <div className="text-xs text-muted-foreground mt-1 italic">
                                    "{application.notes}"
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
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
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    {reviewingId === application.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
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
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                  >
                                    {reviewingId === application.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <>
                                        <CheckCircle2 className="h-4 w-4 mr-1" />
                                        Approve
                                      </>
                                    )}
                                  </Button>
                                </>
                              ) : (
                                <Badge
                                  className={
                                    applicationStatusColors[
                                      application.status as keyof typeof applicationStatusColors
                                    ] || "bg-gray-100"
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
                    ) : (
                      <div className="text-center py-6 text-muted-foreground">
                        <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No applications yet</p>
                        <p className="text-xs mt-1">
                          Students can apply for this volunteer role from the events page
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default VolunteersPage;
