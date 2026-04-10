import { useState, useEffect } from "react";
import {
  Plus, Users, User, ArrowLeft, Clock, Calendar, Trash2, Edit2,
  UserPlus, X, Loader2, ChevronDown, ChevronUp, CheckCircle2,
  AlertCircle, Play
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "../../../utils/cn";
import eventManagementService from "../../../services/eventManagementService";
import type {
  EventFunctionDetail,
  EventActivity,
  CreateEventActivityPayload,
  ActivityParticipant,
} from "../../../types/eventManagement";
import { ACTIVITY_CATEGORIES } from "../../../types/eventManagement";

interface EventActivitiesPageProps {
  eventId: number;
  onBack: () => void;
}

const activityTypeColors = {
  Group: "bg-blue-100 text-blue-700 border-blue-200",
  Single: "bg-purple-100 text-purple-700 border-purple-200",
};

const statusColors = {
  Planning: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Active: "bg-green-100 text-green-700 border-green-200",
  Completed: "bg-blue-100 text-blue-700 border-blue-200",
  Cancelled: "bg-red-100 text-red-700 border-red-200",
};

export const EventActivitiesPage = ({ eventId, onBack }: EventActivitiesPageProps) => {
  const [event, setEvent] = useState<EventFunctionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [expandedActivity, setExpandedActivity] = useState<number | null>(null);
  const [participants, setParticipants] = useState<Record<number, ActivityParticipant[]>>({});
  const [loadingParticipants, setLoadingParticipants] = useState<number | null>(null);

  const loadEvent = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await eventManagementService.getFunctionById(eventId);
      setEvent(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load event details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [eventId]);

  const loadParticipants = async (activityId: number) => {
    if (participants[activityId]) return;
    setLoadingParticipants(activityId);
    try {
      const data = await eventManagementService.getActivityParticipants(activityId);
      setParticipants((prev) => ({ ...prev, [activityId]: data }));
    } catch (err) {
      console.error("Failed to load participants:", err);
    } finally {
      setLoadingParticipants(null);
    }
  };

  const handleActivityCreated = () => {
    setShowAddModal(false);
    loadEvent();
  };

  const handleDeleteActivity = async (activityId: number) => {
    if (!confirm("Are you sure you want to delete this activity?")) return;
    try {
      await eventManagementService.deleteActivity(activityId);
      loadEvent();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete activity.");
    }
  };

  const toggleExpandActivity = (activityId: number) => {
    if (expandedActivity === activityId) {
      setExpandedActivity(null);
    } else {
      setExpandedActivity(activityId);
      loadParticipants(activityId);
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Skeleton className="h-9 w-28 rounded-md" />
            <div className="space-y-1.5">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <Skeleton className="h-9 w-36 rounded-md" />
        </div>
        {/* Event info card */}
        <Card>
          <CardContent className="p-6">
            <div className="grid sm:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-5 w-32" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        {/* Activities list */}
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                    <div className="flex gap-4">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Skeleton className="h-8 w-8 rounded-md" />
                    <Skeleton className="h-8 w-8 rounded-md" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-16 w-16 mx-auto text-red-400 mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">Event Not Found</h3>
        <Button onClick={onBack} variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button onClick={onBack} variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Events
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-foreground">{event.name}</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Manage activities for this event
            </p>
          </div>
        </div>
        <Button
          onClick={() => setShowAddModal(true)}
          className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-lg"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Activity
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
          {error}
        </div>
      )}

      {/* Event Summary Card */}
      <Card className="bg-gradient-to-br from-violet-50 to-purple-50 border-violet-200">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            {event.imageUrl && (
              <img
                src={event.imageUrl}
                alt={event.name}
                className="w-full md:w-48 h-32 object-cover rounded-lg"
              />
            )}
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-violet-100 text-violet-700">{event.category}</Badge>
                <Badge className={statusColors[event.status as keyof typeof statusColors] || "bg-gray-100"}>
                  {event.status}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{event.description}</p>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {formatDateTime(event.eventDate)}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {event.currentAttendees} attendees
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activities Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-violet-600">{event.activities.length}</div>
            <div className="text-sm text-muted-foreground">Total Activities</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">
              {event.activities.filter((a) => a.activityType === "Group").length}
            </div>
            <div className="text-sm text-muted-foreground">Group Activities</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-purple-600">
              {event.activities.filter((a) => a.activityType === "Single").length}
            </div>
            <div className="text-sm text-muted-foreground">Individual Activities</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-green-600">
              {event.activities.reduce((acc, a) => acc + a.currentParticipants, 0)}
            </div>
            <div className="text-sm text-muted-foreground">Total Participants</div>
          </CardContent>
        </Card>
      </div>

      {/* Activities List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">Activities</h3>

        {event.activities.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center">
              <Play className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h4 className="font-semibold text-foreground mb-2">No Activities Yet</h4>
              <p className="text-muted-foreground mb-4">
                Add activities like Group Song, Dance, Decoration, etc.
              </p>
              <Button onClick={() => setShowAddModal(true)} variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add First Activity
              </Button>
            </CardContent>
          </Card>
        ) : (
          event.activities.map((activity) => (
            <Card
              key={activity.id}
              className={cn(
                "transition-all duration-200",
                expandedActivity === activity.id && "ring-2 ring-violet-300"
              )}
            >
              <CardContent className="p-0">
                {/* Activity Header */}
                <div
                  className="p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => toggleExpandActivity(activity.id)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className={cn(
                          "p-2 rounded-lg",
                          activity.activityType === "Group"
                            ? "bg-blue-100 text-blue-600"
                            : "bg-purple-100 text-purple-600"
                        )}>
                          {activity.activityType === "Group" ? (
                            <Users className="h-5 w-5" />
                          ) : (
                            <User className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground">{activity.name}</h4>
                          <p className="text-sm text-muted-foreground">{activity.category}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 mb-2">
                        <Badge className={activityTypeColors[activity.activityType]}>
                          {activity.activityType === "Group" ? "Group Activity" : "Individual Activity"}
                        </Badge>
                        <Badge variant="outline">
                          {activity.currentParticipants}/{activity.maxParticipants || "∞"} participants
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {formatDateTime(activity.startTime)} - {formatDateTime(activity.endTime)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteActivity(activity.id);
                        }}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      {expandedActivity === activity.id ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Content - Participants */}
                {expandedActivity === activity.id && (
                  <div className="border-t border-border p-4 bg-muted/30">
                    <div className="flex items-center justify-between mb-4">
                      <h5 className="font-semibold text-foreground flex items-center gap-2">
                        <UserPlus className="h-4 w-4 text-violet-600" />
                        Participants ({activity.currentParticipants})
                      </h5>
                    </div>

                    {loadingParticipants === activity.id ? (
                      <div className="flex items-center justify-center py-4">
                        <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
                      </div>
                    ) : participants[activity.id]?.length > 0 ? (
                      <div className="grid gap-2">
                        {participants[activity.id].map((participant) => (
                          <div
                            key={participant.id}
                            className="flex items-center justify-between p-3 bg-background rounded-lg border border-border"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                                {participant.userName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-medium text-foreground">
                                  {participant.userName}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {participant.studentId || participant.userEmail}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {new Date(participant.joinedAt).toLocaleDateString()}
                              </Badge>
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-muted-foreground">
                        <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No participants yet</p>
                        <p className="text-xs mt-1">Students can join this activity from the public events page</p>
                      </div>
                    )}

                    {/* Volunteer Opportunities */}
                    {activity.volunteerOpportunities.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-border">
                        <h6 className="font-medium text-foreground mb-3">Volunteer Opportunities</h6>
                        <div className="grid gap-2">
                          {activity.volunteerOpportunities.map((vol) => (
                            <div
                              key={vol.id}
                              className="flex items-center justify-between p-2 bg-green-50 rounded-lg border border-green-200"
                            >
                              <div>
                                <span className="font-medium text-green-700">{vol.roleName}</span>
                                {vol.notes && (
                                  <span className="text-sm text-green-600 ml-2">- {vol.notes}</span>
                                )}
                              </div>
                              <Badge className="bg-green-100 text-green-700">
                                {vol.confirmedCount}/{vol.neededCount}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Activity Modal */}
      {showAddModal && (
        <AddActivityModal
          eventId={eventId}
          onClose={() => setShowAddModal(false)}
          onCreated={handleActivityCreated}
        />
      )}
    </div>
  );
};

// Add Activity Modal
interface AddActivityModalProps {
  eventId: number;
  onClose: () => void;
  onCreated: () => void;
}

const AddActivityModal = ({ eventId, onClose, onCreated }: AddActivityModalProps) => {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Performance");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [activityType, setActivityType] = useState<"Group" | "Single">("Group");
  const [maxParticipants, setMaxParticipants] = useState("0");

  const [volunteerRole, setVolunteerRole] = useState("");
  const [volunteerNotes, setVolunteerNotes] = useState("");
  const [volunteerCount, setVolunteerCount] = useState("1");
  const [volunteers, setVolunteers] = useState<
    { roleName: string; notes: string; neededCount: number }[]
  >([]);

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const addVolunteer = () => {
    if (!volunteerRole) return;
    setVolunteers((prev) => [
      ...prev,
      { roleName: volunteerRole, notes: volunteerNotes, neededCount: parseInt(volunteerCount) || 1 },
    ]);
    setVolunteerRole("");
    setVolunteerNotes("");
    setVolunteerCount("1");
  };

  const removeVolunteer = (index: number) => {
    setVolunteers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    if (!name || !startTime || !endTime) {
      setError("Activity name, start time and end time are required.");
      return;
    }

    setCreating(true);
    setError("");

    try {
      await eventManagementService.createActivity(eventId, {
        name,
        category,
        description,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        activityType,
        maxParticipants: parseInt(maxParticipants) || 0,
        volunteerOpportunities: volunteers,
      });
      onCreated();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create activity.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-violet-600 to-purple-600 text-white px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <Plus className="h-6 w-6" />
            <h2 className="text-xl font-bold">Add Activity</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-140px)] p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
              {error}
            </div>
          )}

          {/* Activity Type Selection */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setActivityType("Group")}
              className={cn(
                "p-4 rounded-xl border-2 transition-all",
                activityType === "Group"
                  ? "border-blue-500 bg-blue-50"
                  : "border-border hover:border-blue-300"
              )}
            >
              <Users className={cn("h-8 w-8 mx-auto mb-2", activityType === "Group" ? "text-blue-600" : "text-muted-foreground")} />
              <div className={cn("font-semibold", activityType === "Group" ? "text-blue-600" : "text-foreground")}>
                Group Activity
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Multiple students can join together
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActivityType("Single")}
              className={cn(
                "p-4 rounded-xl border-2 transition-all",
                activityType === "Single"
                  ? "border-purple-500 bg-purple-50"
                  : "border-border hover:border-purple-300"
              )}
            >
              <User className={cn("h-8 w-8 mx-auto mb-2", activityType === "Single" ? "text-purple-600" : "text-muted-foreground")} />
              <div className={cn("font-semibold", activityType === "Single" ? "text-purple-600" : "text-foreground")}>
                Individual Activity
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Single participant per slot
              </div>
            </button>
          </div>

          {/* Basic Details */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">Activity Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Group Song, Dance Performance"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {ACTIVITY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Max Participants</label>
              <input
                type="number"
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
                min="0"
                placeholder="0 = unlimited"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Start Time *</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">End Time *</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happens in this activity..."
                rows={2}
                className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Volunteer Opportunities */}
          <div className="border border-border rounded-lg p-4 bg-muted/30">
            <h4 className="font-semibold text-foreground mb-3 text-sm">
              Volunteer Opportunities (Optional)
            </h4>
            <div className="grid md:grid-cols-3 gap-3">
              <input
                value={volunteerRole}
                onChange={(e) => setVolunteerRole(e.target.value)}
                placeholder="Role name"
                className="h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <input
                type="number"
                value={volunteerCount}
                onChange={(e) => setVolunteerCount(e.target.value)}
                min="1"
                placeholder="Count"
                className="h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <Button onClick={addVolunteer} variant="outline" className="h-10">
                <Plus className="h-4 w-4 mr-2" />
                Add
              </Button>
            </div>
            {volunteers.length > 0 && (
              <div className="mt-3 space-y-2">
                {volunteers.map((vol, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 bg-green-50 rounded-lg border border-green-200"
                  >
                    <span className="text-sm text-green-700">
                      {vol.roleName} ({vol.neededCount})
                    </span>
                    <button
                      onClick={() => removeVolunteer(index)}
                      className="text-red-500 hover:text-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-card border-t border-border px-6 py-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={creating}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={creating || !name || !startTime || !endTime}
            className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Add Activity
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EventActivitiesPage;
