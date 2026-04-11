import { useState, useEffect } from "react";
import {
  Plus, Users, User, ArrowLeft, Clock, Trash2,
  UserPlus, X, Loader2, ChevronDown, ChevronUp, CheckCircle2,
  AlertCircle, Play, HandHeart, Paintbrush, UtensilsCrossed,
  Megaphone, ShieldCheck, Star, Settings2
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "../../../utils/cn";
import eventManagementService from "../../../services/eventManagementService";
import type {
  EventFunctionDetail,
  EventActivity,
  ActivityParticipant,
} from "../../../types/eventManagement";
import { ACTIVITY_CATEGORIES } from "../../../types/eventManagement";

interface EventActivitiesPageProps {
  eventId: number;
  onBack: () => void;
}

const activityTypeConfig = {
  Group: {
    color: "bg-blue-100 text-blue-700 border-blue-200",
    icon: Users,
    iconBg: "bg-blue-100 text-blue-600",
    label: "Group Activity",
    hint: "Multiple participants can join together",
  },
  Single: {
    color: "bg-purple-100 text-purple-700 border-purple-200",
    icon: User,
    iconBg: "bg-purple-100 text-purple-600",
    label: "Individual Activity",
    hint: "Single participant per slot",
  },
};

const statusColors: Record<string, string> = {
  Planning: "bg-yellow-100 text-yellow-700",
  Active: "bg-green-100 text-green-700",
  Completed: "bg-blue-100 text-blue-700",
  Cancelled: "bg-red-100 text-red-700",
};

// Common volunteer role presets with icons
const VOLUNTEER_PRESETS = [
  { label: "Decoration", icon: Paintbrush, color: "text-pink-600" },
  { label: "Food Management", icon: UtensilsCrossed, color: "text-orange-600" },
  { label: "Coordination", icon: Megaphone, color: "text-blue-600" },
  { label: "Security", icon: ShieldCheck, color: "text-gray-600" },
  { label: "Stage Setup", icon: Star, color: "text-yellow-600" },
  { label: "Technical", icon: Settings2, color: "text-violet-600" },
];

export const EventActivitiesPage = ({ eventId, onBack }: EventActivitiesPageProps) => {
  const [event, setEvent] = useState<EventFunctionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [expandedActivity, setExpandedActivity] = useState<number | null>(null);
  const [participants, setParticipants] = useState<Record<number, ActivityParticipant[]>>({});
  const [loadingParticipants, setLoadingParticipants] = useState<number | null>(null);
  const [addVolunteerForActivity, setAddVolunteerForActivity] = useState<EventActivity | null>(null);
  const [deletingVolunteer, setDeletingVolunteer] = useState<number | null>(null);
  const [deletingActivity, setDeletingActivity] = useState<number | null>(null);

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
    } catch {
      // silently fail
    } finally {
      setLoadingParticipants(null);
    }
  };

  const handleDeleteActivity = async (activityId: number) => {
    if (!confirm("Delete this activity and all its volunteer roles?")) return;
    setDeletingActivity(activityId);
    try {
      await eventManagementService.deleteActivity(activityId);
      loadEvent();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete activity.");
    } finally {
      setDeletingActivity(null);
    }
  };

  const handleDeleteVolunteer = async (opportunityId: number) => {
    if (!confirm("Remove this volunteer role?")) return;
    setDeletingVolunteer(opportunityId);
    try {
      await eventManagementService.deleteVolunteerOpportunity(opportunityId);
      loadEvent();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete volunteer role.");
    } finally {
      setDeletingVolunteer(null);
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

  const formatDateTime = (dateString: string) =>
    new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const totalVolunteers = event?.activities.reduce(
    (sum, a) => sum + a.volunteerOpportunities.reduce((s, v) => s + v.neededCount, 0), 0
  ) ?? 0;
  const confirmedVolunteers = event?.activities.reduce(
    (sum, a) => sum + a.volunteerOpportunities.reduce((s, v) => s + v.confirmedCount, 0), 0
  ) ?? 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-16 w-16 mx-auto text-red-400 mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">Event Not Found</h3>
        <Button onClick={onBack} variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" /> Go Back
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
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Events
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-foreground">{event.name}</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Activities & Volunteer Management</p>
          </div>
        </div>
        <Button
          onClick={() => setShowAddModal(true)}
          className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-lg"
        >
          <Plus className="h-4 w-4 mr-2" /> Add Activity
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Total Activities", value: event.activities.length, color: "text-violet-600" },
          { label: "Group", value: event.activities.filter((a) => a.activityType === "Group").length, color: "text-blue-600" },
          { label: "Individual", value: event.activities.filter((a) => a.activityType === "Single").length, color: "text-purple-600" },
          { label: "Volunteers Needed", value: totalVolunteers, color: "text-green-600" },
          { label: "Confirmed", value: confirmedVolunteers, color: "text-emerald-600" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 text-center">
              <div className={`text-3xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Volunteer fill bar (global) */}
      {totalVolunteers > 0 && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-green-800 flex items-center gap-2">
              <HandHeart className="h-4 w-4" /> Overall Volunteer Fill Rate
            </span>
            <span className="text-sm font-bold text-green-700">
              {confirmedVolunteers}/{totalVolunteers} filled ({Math.round((confirmedVolunteers / totalVolunteers) * 100)}%)
            </span>
          </div>
          <div className="h-2.5 bg-green-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all"
              style={{ width: `${Math.min(100, (confirmedVolunteers / totalVolunteers) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Activities List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">Activities</h3>

        {event.activities.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-10 text-center">
              <Play className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
              <h4 className="font-semibold text-foreground mb-2">No Activities Yet</h4>
              <p className="text-sm text-muted-foreground mb-4">
                Add activities like Group Song, Dance, Decoration setup, etc.
              </p>
              <Button onClick={() => setShowAddModal(true)} variant="outline">
                <Plus className="h-4 w-4 mr-2" /> Add First Activity
              </Button>
            </CardContent>
          </Card>
        ) : (
          event.activities.map((activity) => {
            const typeConfig = activityTypeConfig[activity.activityType];
            const TypeIcon = typeConfig.icon;
            const actVolNeeded = activity.volunteerOpportunities.reduce((s, v) => s + v.neededCount, 0);
            const actVolConfirmed = activity.volunteerOpportunities.reduce((s, v) => s + v.confirmedCount, 0);
            const isExpanded = expandedActivity === activity.id;

            return (
              <Card
                key={activity.id}
                className={cn(
                  "transition-all duration-200 overflow-hidden",
                  isExpanded && "ring-2 ring-violet-300"
                )}
              >
                {/* Activity Header */}
                <div className="p-5">
                  <div className="flex items-start gap-4">
                    {/* Type icon */}
                    <div className={cn("p-2.5 rounded-xl flex-shrink-0", typeConfig.iconBg)}>
                      <TypeIcon className="h-5 w-5" />
                    </div>

                    {/* Main info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-foreground text-base">{activity.name}</h4>
                          <p className="text-sm text-muted-foreground">{activity.category}</p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setAddVolunteerForActivity(activity)}
                            className="text-green-600 hover:text-green-700 hover:bg-green-50 text-xs h-8 px-2"
                          >
                            <Plus className="h-3.5 w-3.5 mr-1" /> Volunteer Role
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteActivity(activity.id)}
                            disabled={deletingActivity === activity.id}
                            className="text-red-500 hover:text-red-600 hover:bg-red-50 h-8 w-8 p-0"
                          >
                            {deletingActivity === activity.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      {/* Badges row */}
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Badge className={typeConfig.color}>{typeConfig.label}</Badge>
                        <Badge variant="outline" className="text-xs">
                          <Users className="h-3 w-3 mr-1" />
                          {activity.currentParticipants}/{activity.maxParticipants || "∞"} participants
                        </Badge>
                        {activity.status && (
                          <Badge className={cn("text-xs", statusColors[activity.status] || "bg-gray-100 text-gray-700")}>
                            {activity.status}
                          </Badge>
                        )}
                      </div>

                      {/* Time */}
                      <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDateTime(activity.startTime)} — {formatDateTime(activity.endTime)}
                      </div>

                      {/* Volunteer Opportunities — always visible */}
                      {activity.volunteerOpportunities.length > 0 && (
                        <div className="mt-4 border-t border-border pt-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                              <HandHeart className="h-3.5 w-3.5 text-green-600" />
                              Volunteer Roles
                            </span>
                            {actVolNeeded > 0 && (
                              <span className="text-xs text-muted-foreground">
                                {actVolConfirmed}/{actVolNeeded} filled
                              </span>
                            )}
                          </div>

                          {/* Volunteer progress bar */}
                          {actVolNeeded > 0 && (
                            <div className="h-1.5 bg-green-100 rounded-full overflow-hidden mb-3">
                              <div
                                className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                                style={{
                                  width: `${Math.min(100, (actVolConfirmed / actVolNeeded) * 100)}%`,
                                }}
                              />
                            </div>
                          )}

                          <div className="grid sm:grid-cols-2 gap-2">
                            {activity.volunteerOpportunities.map((vol) => {
                              const isFull = vol.confirmedCount >= vol.neededCount;
                              return (
                                <div
                                  key={vol.id}
                                  className={cn(
                                    "flex items-center justify-between p-2.5 rounded-lg border text-sm",
                                    isFull
                                      ? "bg-emerald-50 border-emerald-200"
                                      : "bg-green-50 border-green-200"
                                  )}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <HandHeart className={cn("h-4 w-4 flex-shrink-0", isFull ? "text-emerald-600" : "text-green-600")} />
                                    <div className="min-w-0">
                                      <div className={cn("font-medium truncate", isFull ? "text-emerald-700" : "text-green-700")}>
                                        {vol.roleName}
                                      </div>
                                      {vol.notes && (
                                        <div className="text-xs text-muted-foreground truncate">{vol.notes}</div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                                    <span className={cn(
                                      "text-xs font-semibold px-2 py-0.5 rounded-full",
                                      isFull ? "bg-emerald-200 text-emerald-800" : "bg-green-200 text-green-800"
                                    )}>
                                      {vol.confirmedCount}/{vol.neededCount}
                                    </span>
                                    <button
                                      onClick={() => handleDeleteVolunteer(vol.id)}
                                      disabled={deletingVolunteer === vol.id}
                                      className="text-red-400 hover:text-red-600 transition-colors"
                                    >
                                      {deletingVolunteer === vol.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <X className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {activity.volunteerOpportunities.length === 0 && (
                        <button
                          onClick={() => setAddVolunteerForActivity(activity)}
                          className="mt-3 text-xs text-muted-foreground hover:text-green-600 flex items-center gap-1 transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add volunteer roles for this activity
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expand/collapse participants toggle */}
                <div
                  className="flex items-center justify-between px-5 py-2.5 border-t border-border bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => toggleExpandActivity(activity.id)}
                >
                  <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <UserPlus className="h-3.5 w-3.5" />
                    Participants ({activity.currentParticipants})
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>

                {/* Expanded — Participants */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-3 border-t border-border bg-muted/10">
                    {loadingParticipants === activity.id ? (
                      <div className="flex items-center justify-center py-6">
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
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                                {participant.userName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-medium text-foreground text-sm">{participant.userName}</div>
                                <div className="text-xs text-muted-foreground">
                                  {participant.studentId || participant.userEmail}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {new Date(participant.joinedAt).toLocaleDateString()}
                              </span>
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-muted-foreground">
                        <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No participants yet</p>
                        <p className="text-xs mt-1">Students can join from the public events page</p>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>

      {/* Add Activity Modal */}
      {showAddModal && (
        <AddActivityModal
          eventId={eventId}
          onClose={() => setShowAddModal(false)}
          onCreated={() => { setShowAddModal(false); loadEvent(); }}
        />
      )}

      {/* Add Volunteer Role Modal */}
      {addVolunteerForActivity && (
        <AddVolunteerRoleModal
          activity={addVolunteerForActivity}
          onClose={() => setAddVolunteerForActivity(null)}
          onCreated={() => { setAddVolunteerForActivity(null); loadEvent(); }}
        />
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Add Activity Modal
// ─────────────────────────────────────────────────────────────────────────────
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
  const [volunteers, setVolunteers] = useState<{ roleName: string; notes: string; neededCount: number }[]>([]);

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const addVolunteer = () => {
    if (!volunteerRole.trim()) return;
    setVolunteers((prev) => [
      ...prev,
      { roleName: volunteerRole.trim(), notes: volunteerNotes.trim(), neededCount: parseInt(volunteerCount) || 1 },
    ]);
    setVolunteerRole("");
    setVolunteerNotes("");
    setVolunteerCount("1");
  };

  const addPreset = (preset: string) => {
    if (volunteers.find((v) => v.roleName === preset)) return;
    setVolunteers((prev) => [...prev, { roleName: preset, notes: "", neededCount: 1 }]);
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
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-purple-600 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Plus className="h-6 w-6" />
            <h2 className="text-xl font-bold">Add Activity</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>
          )}

          {/* Activity Type */}
          <div className="grid grid-cols-2 gap-4">
            {(["Group", "Single"] as const).map((type) => {
              const cfg = activityTypeConfig[type];
              const Icon = cfg.icon;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setActivityType(type)}
                  className={cn(
                    "p-4 rounded-xl border-2 transition-all text-left",
                    activityType === type
                      ? type === "Group" ? "border-blue-500 bg-blue-50" : "border-purple-500 bg-purple-50"
                      : "border-border hover:border-gray-300"
                  )}
                >
                  <Icon className={cn("h-7 w-7 mb-2", activityType === type
                    ? type === "Group" ? "text-blue-600" : "text-purple-600"
                    : "text-muted-foreground"
                  )} />
                  <div className={cn("font-semibold text-sm", activityType === type
                    ? type === "Group" ? "text-blue-700" : "text-purple-700"
                    : "text-foreground"
                  )}>
                    {cfg.label}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{cfg.hint}</div>
                </button>
              );
            })}
          </div>

          {/* Basic Details */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">Activity Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Group Song, Dance Performance, Decoration Setup"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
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
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Start Time *</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">End Time *</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What happens in this activity..."
                rows={2}
                className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm resize-none"
              />
            </div>
          </div>

          {/* Volunteer Opportunities */}
          <div className="border border-green-200 rounded-xl p-4 bg-green-50/50">
            <h4 className="font-semibold text-foreground mb-3 text-sm flex items-center gap-2">
              <HandHeart className="h-4 w-4 text-green-600" />
              Volunteer Roles Needed
            </h4>

            {/* Quick presets */}
            <div className="flex flex-wrap gap-2 mb-3">
              {VOLUNTEER_PRESETS.map((p) => {
                const Icon = p.icon;
                const already = volunteers.find((v) => v.roleName === p.label);
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => addPreset(p.label)}
                    disabled={!!already}
                    className={cn(
                      "flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all",
                      already
                        ? "bg-green-200 text-green-800 border-green-300 cursor-default"
                        : "bg-white border-gray-200 hover:border-green-400 hover:bg-green-50 cursor-pointer"
                    )}
                  >
                    <Icon className={cn("h-3.5 w-3.5", already ? "text-green-700" : p.color)} />
                    {p.label}
                    {already && <CheckCircle2 className="h-3 w-3 text-green-700" />}
                  </button>
                );
              })}
            </div>

            {/* Custom role input */}
            <div className="grid grid-cols-[1fr_80px_auto] gap-2">
              <input
                value={volunteerRole}
                onChange={(e) => setVolunteerRole(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addVolunteer()}
                placeholder="Custom role name..."
                className="h-9 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
              />
              <input
                type="number"
                value={volunteerCount}
                onChange={(e) => setVolunteerCount(e.target.value)}
                min="1"
                placeholder="Count"
                className="h-9 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
              />
              <Button onClick={addVolunteer} variant="outline" size="sm" className="h-9 border-green-300 text-green-700 hover:bg-green-50">
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {/* Added roles */}
            {volunteers.length > 0 && (
              <div className="mt-3 space-y-2">
                {volunteers.map((vol, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-green-200"
                  >
                    <div className="flex items-center gap-2">
                      <HandHeart className="h-4 w-4 text-green-600" />
                      <span className="text-sm text-green-800 font-medium">{vol.roleName}</span>
                      <span className="text-xs text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                        {vol.neededCount} needed
                      </span>
                    </div>
                    <button
                      onClick={() => setVolunteers((prev) => prev.filter((_, i) => i !== index))}
                      className="text-red-400 hover:text-red-600 transition-colors"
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
        <div className="border-t border-border px-6 py-4 flex items-center justify-end gap-3 bg-card">
          <Button variant="outline" onClick={onClose} disabled={creating}>Cancel</Button>
          <Button
            onClick={handleCreate}
            disabled={creating || !name || !startTime || !endTime}
            className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white"
          >
            {creating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
            {creating ? "Creating..." : "Add Activity"}
          </Button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Add Volunteer Role to Existing Activity Modal
// ─────────────────────────────────────────────────────────────────────────────
interface AddVolunteerRoleModalProps {
  activity: EventActivity;
  onClose: () => void;
  onCreated: () => void;
}

const AddVolunteerRoleModal = ({ activity, onClose, onCreated }: AddVolunteerRoleModalProps) => {
  const [roleName, setRoleName] = useState("");
  const [notes, setNotes] = useState("");
  const [neededCount, setNeededCount] = useState("1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!roleName.trim()) { setError("Role name is required."); return; }
    setSaving(true);
    setError("");
    try {
      await eventManagementService.addVolunteerOpportunity(activity.id, {
        roleName: roleName.trim(),
        notes: notes.trim(),
        neededCount: parseInt(neededCount) || 1,
      });
      onCreated();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to add volunteer role.");
    } finally {
      setSaving(false);
    }
  };

  const selectPreset = (preset: string) => setRoleName(preset);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <HandHeart className="h-5 w-5" />
            <div>
              <h2 className="text-lg font-bold">Add Volunteer Role</h2>
              <p className="text-green-100 text-xs">{activity.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>
          )}

          {/* Quick presets */}
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">Quick Select</label>
            <div className="flex flex-wrap gap-2">
              {VOLUNTEER_PRESETS.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => selectPreset(p.label)}
                    className={cn(
                      "flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all",
                      roleName === p.label
                        ? "bg-green-100 border-green-400 text-green-800"
                        : "bg-white border-gray-200 hover:border-green-300 hover:bg-green-50"
                    )}
                  >
                    <Icon className={cn("h-3.5 w-3.5", p.color)} />
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Role Name *</label>
            <input
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g., Decoration, Food Management, Coordination"
              className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Volunteers Needed</label>
            <input
              type="number"
              value={neededCount}
              onChange={(e) => setNeededCount(e.target.value)}
              min="1"
              className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any specific requirements or responsibilities..."
              rows={2}
              className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 text-sm resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={saving || !roleName.trim()}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
            >
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <HandHeart className="h-4 w-4 mr-2" />}
              {saving ? "Saving..." : "Add Role"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventActivitiesPage;
