import { useState, useRef } from "react";
import {
  Plus, Calendar, MapPin, Users, Star, Globe, Clock, Eye, Trash2,
  Search, Filter, X, Upload, Image as ImageIcon, Loader2, PartyPopper,
  ChevronRight, CalendarDays, MoreVertical, Edit2, AlertTriangle, Check, HandHeart, Home
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { cn } from "../../../utils/cn";
import type {
  EventFunctionListItem,
  EventFunctionDetail,
  CreateEventFunctionPayload,
  UpdateEventFunctionPayload,
} from "../../../types/eventManagement";
import { EVENT_CATEGORIES } from "../../../types/eventManagement";

interface EventsPageProps {
  events: EventFunctionListItem[];
  loading: boolean;
  onCreate: (payload: CreateEventFunctionPayload) => Promise<EventFunctionDetail>;
  onUploadImage: (eventId: number, file: File) => Promise<void>;
  onDelete: (eventId: number) => Promise<void>;
  onEdit?: (eventId: number, payload: UpdateEventFunctionPayload) => Promise<EventFunctionDetail>;
  onToggleHomePage?: (eventId: number, showOnHomePage: boolean) => Promise<EventFunctionDetail>;
  onViewActivities: (eventId: number) => void;
  onViewVolunteers: (eventId: number) => void;
}

const statusColors: Record<string, string> = {
  Planning: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Open: "bg-green-100 text-green-700 border-green-200",
  Closed: "bg-gray-100 text-gray-700 border-gray-200",
  Completed: "bg-blue-100 text-blue-700 border-blue-200",
  Cancelled: "bg-red-100 text-red-700 border-red-200",
};

const categoryColors: Record<string, string> = {
  Academic: "bg-indigo-500",
  Cultural: "bg-pink-500",
  Sports: "bg-green-500",
  Club: "bg-purple-500",
  Workshops: "bg-orange-500",
  Social: "bg-cyan-500",
  Career: "bg-amber-500",
  Other: "bg-gray-500",
};

export const EventsPage = ({
  events,
  loading,
  onCreate,
  onUploadImage,
  onDelete,
  onEdit,
  onToggleHomePage,
  onViewActivities,
  onViewVolunteers,
}: EventsPageProps) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [selectedEvent, setSelectedEvent] = useState<EventFunctionListItem | null>(null);

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.venue.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      filterCategory === "All" || event.category === filterCategory;
    const matchesStatus =
      filterStatus === "All" || event.status === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Events</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage event registrations, activities, and volunteer workflows
          </p>
        </div>
        <Button
          onClick={() => setShowAddModal(true)}
          className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-lg"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Event
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events..."
            className="w-full h-10 pl-10 pr-4 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="h-10 px-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="All">All Categories</option>
          {EVENT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-10 px-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="All">All Status</option>
          <option value="Planning">Planning</option>
          <option value="Open">Open</option>
          <option value="Closed">Closed</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="text-center py-12">
          <CalendarDays className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            No events found
          </h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery || filterCategory !== "All" || filterStatus !== "All"
              ? "Try adjusting your filters"
              : "Create your first event to get started"}
          </p>
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-violet-600 hover:bg-violet-700 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Event
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onViewActivities={() => onViewActivities(event.id)}
              onViewVolunteers={() => onViewVolunteers(event.id)}
              onEdit={() => {
                setSelectedEvent(event);
                setShowEditModal(true);
              }}
              onDelete={() => {
                setSelectedEvent(event);
                setShowDeleteConfirm(true);
              }}
              onToggleHomePage={
                onToggleHomePage
                  ? () => onToggleHomePage(event.id, !event.showOnHomePage)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {/* Add Event Modal */}
      {showAddModal && (
        <AddEventModal
          onClose={() => setShowAddModal(false)}
          onCreate={onCreate}
          onUploadImage={onUploadImage}
        />
      )}

      {/* Edit Event Modal */}
      {showEditModal && selectedEvent && (
        <EditEventModal
          event={selectedEvent}
          onClose={() => {
            setShowEditModal(false);
            setSelectedEvent(null);
          }}
          onUpdate={async (payload) => {
            if (onEdit) {
              await onEdit(selectedEvent.id, payload);
            }
            setShowEditModal(false);
            setSelectedEvent(null);
          }}
          onUploadImage={onUploadImage}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && selectedEvent && (
        <DeleteConfirmModal
          eventName={selectedEvent.name}
          onConfirm={async () => {
            try {
              await onDelete(selectedEvent.id);
              setShowDeleteConfirm(false);
              setSelectedEvent(null);
            } catch {
              // Error handled by parent
            }
          }}
          onCancel={() => {
            setShowDeleteConfirm(false);
            setSelectedEvent(null);
          }}
        />
      )}
    </div>
  );
};

// Event Card Component
interface EventCardProps {
  event: EventFunctionListItem;
  onViewActivities: () => void;
  onViewVolunteers: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleHomePage?: () => Promise<unknown> | void;
}

const EventCard = ({ event, onViewActivities, onViewVolunteers, onEdit, onDelete, onToggleHomePage }: EventCardProps) => {
  const [showMenu, setShowMenu] = useState(false);
  const [togglingHomePage, setTogglingHomePage] = useState(false);

  const eventSetupLabel = event.registrationRequired
    ? event.activitiesCount > 0
      ? "Registration + Activities"
      : "Registration Only"
    : event.activitiesCount > 0
      ? "Activities Only"
      : "No Registration / No Activities";

  const eventSetupClassName = event.registrationRequired
    ? event.activitiesCount > 0
      ? "bg-indigo-100 text-indigo-700 border-indigo-200"
      : "bg-blue-100 text-blue-700 border-blue-200"
    : event.activitiesCount > 0
      ? "bg-violet-100 text-violet-700 border-violet-200"
      : "bg-gray-100 text-gray-700 border-gray-200";

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Card className="group overflow-hidden hover:shadow-xl transition-all duration-300 border-border/50 hover:border-violet-300">
      {/* Image Section */}
      <div className="relative h-48 overflow-hidden">
        {event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
            <CalendarDays className="h-16 w-16 text-white/50" />
          </div>
        )}

        {/* Overlay badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <Badge
            className={cn(
              "text-xs font-medium text-white border-0",
              categoryColors[event.category] || "bg-gray-500"
            )}
          >
            {event.category}
          </Badge>
          {event.isFeatured && (
            <Badge className="bg-amber-500 text-white border-0">
              <Star className="h-3 w-3 mr-1 fill-current" />
              Featured
            </Badge>
          )}
          {event.showOnHomePage && (
            <Badge className="bg-cyan-500 text-white border-0">
              <Home className="h-3 w-3 mr-1 fill-current" />
              Home
            </Badge>
          )}
        </div>

        {/* Status badge */}
        <div className="absolute top-3 right-3">
          <Badge className={cn("text-xs", statusColors[event.status])}>
            {event.status}
          </Badge>
        </div>

        {/* Actions dropdown */}
        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="p-2 bg-black/50 backdrop-blur-sm rounded-full text-white hover:bg-black/70 transition-colors"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {showMenu && (
              <div className="absolute right-0 bottom-full mb-2 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-border py-1 min-w-[140px] z-10">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit();
                    setShowMenu(false);
                  }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted flex items-center gap-2"
                >
                  <Edit2 className="h-4 w-4" />
                  Edit
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewActivities();
                    setShowMenu(false);
                  }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted flex items-center gap-2"
                >
                  <Eye className="h-4 w-4" />
                  Manage Activities
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewVolunteers();
                    setShowMenu(false);
                  }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted flex items-center gap-2"
                >
                  <HandHeart className="h-4 w-4" />
                  Manage Volunteers
                </button>
                {onToggleHomePage && (
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      setShowMenu(false);
                      setTogglingHomePage(true);
                      try {
                        await onToggleHomePage();
                      } finally {
                        setTogglingHomePage(false);
                      }
                    }}
                    disabled={!event.isPublic && !event.showOnHomePage}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50 flex items-center gap-2"
                  >
                    <Home className={`h-4 w-4 ${event.showOnHomePage ? "fill-current" : ""}`} />
                    {event.showOnHomePage ? "Hide From Home" : event.isPublic ? "Show On Home" : "Public Required"}
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                    setShowMenu(false);
                  }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-red-50 text-red-600 flex items-center gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content Section */}
      <CardContent className="p-4 space-y-3">
        <div>
          <h3 className="font-bold text-lg text-foreground line-clamp-1 group-hover:text-violet-600 transition-colors">
            {event.name}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
            {event.description || "No description provided"}
          </p>
        </div>

        {/* Event details */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4 text-violet-500" />
            <span>{formatDate(event.eventDate)}</span>
            <span className="text-muted-foreground/50">|</span>
            <Clock className="h-3.5 w-3.5 text-violet-500" />
            <span>{formatTime(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="h-4 w-4 text-violet-500" />
            <span className="line-clamp-1">{event.venue}</span>
          </div>
        </div>

        {/* Stats row */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="flex items-center gap-4">
            {event.registrationRequired && (
              <div className="flex items-center gap-1.5 text-sm">
                <Users className="h-4 w-4 text-violet-500" />
                <span className="font-semibold text-foreground">
                  {event.currentAttendees}
                </span>
                {event.maxAttendees > 0 && (
                  <span className="text-muted-foreground">
                    /{event.maxAttendees}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">registered</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-sm">
              <CalendarDays className="h-4 w-4 text-violet-500" />
              <span className="font-semibold text-foreground">
                {event.activitiesCount}
              </span>
              <span className="text-muted-foreground text-xs">
                {event.activitiesCount === 1 ? "activity" : "activities"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {event.isPublic && (
              <Globe className="h-4 w-4 text-green-500" />
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge className={cn("text-xs", eventSetupClassName)}>{eventSetupLabel}</Badge>
          {event.showOnHomePage && (
            <Badge variant="outline" className="border-cyan-200 bg-cyan-50 text-cyan-700">
              <Home className="mr-1 h-3 w-3" />
              Home page enabled
            </Badge>
          )}
          {event.registrationRequired && event.maxAttendees > 0 && (
            <Badge
              variant="outline"
              className={cn(
                "text-xs",
                event.currentAttendees >= event.maxAttendees
                  ? "border-red-200 text-red-700 bg-red-50"
                  : event.currentAttendees >= event.maxAttendees * 0.8
                  ? "border-orange-200 text-orange-700 bg-orange-50"
                  : "border-gray-200 text-gray-600"
              )}
            >
              <Users className="h-3 w-3 mr-1" />
              {event.currentAttendees >= event.maxAttendees
                ? "Full"
                : `${event.maxAttendees - event.currentAttendees} seats left`}
            </Badge>
          )}
        </div>

        {/* Management Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button
            onClick={onEdit}
            variant="outline"
            className="group/btn hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700 text-sm"
          >
            <Edit2 className="h-3.5 w-3.5 mr-2" />
            Edit Event
            <ChevronRight className="h-4 w-4 ml-auto group-hover/btn:translate-x-1 transition-transform" />
          </Button>
          <Button
            onClick={onViewActivities}
            variant="outline"
            className="group/btn hover:bg-violet-50 hover:border-violet-300 hover:text-violet-700 text-sm"
          >
            <Eye className="h-3.5 w-3.5 mr-2" />
            Activities
            {event.activitiesCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-violet-100 text-violet-700 rounded-full">
                {event.activitiesCount}
              </span>
            )}
            <ChevronRight className="h-4 w-4 ml-auto group-hover/btn:translate-x-1 transition-transform" />
          </Button>
          <Button
            onClick={onViewVolunteers}
            variant="outline"
            className="group/btn border-green-200 text-green-700 hover:bg-green-50 hover:border-green-300 text-sm"
          >
            <HandHeart className="h-3.5 w-3.5 mr-2" />
            Volunteers
            <ChevronRight className="h-4 w-4 ml-auto group-hover/btn:translate-x-1 transition-transform" />
          </Button>
          {onToggleHomePage && (
            <Button
              onClick={async () => {
                setTogglingHomePage(true);
                try {
                  await onToggleHomePage();
                } finally {
                  setTogglingHomePage(false);
                }
              }}
              variant="outline"
              disabled={togglingHomePage || (!event.isPublic && !event.showOnHomePage)}
              className={cn(
                "group/btn text-sm",
                event.showOnHomePage
                  ? "border-cyan-200 bg-cyan-50 text-cyan-700 hover:bg-cyan-100 hover:border-cyan-300"
                  : "hover:bg-cyan-50 hover:border-cyan-300 hover:text-cyan-700"
              )}
            >
              {togglingHomePage ? (
                <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
              ) : (
                <Home className={`h-3.5 w-3.5 mr-2 ${event.showOnHomePage ? "fill-current" : ""}`} />
              )}
              {event.showOnHomePage ? "On Home Page" : event.isPublic ? "Show On Home" : "Public Required"}
              <ChevronRight className="h-4 w-4 ml-auto group-hover/btn:translate-x-1 transition-transform" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Add Event Modal Component
interface AddEventModalProps {
  onClose: () => void;
  onCreate: (payload: CreateEventFunctionPayload) => Promise<EventFunctionDetail>;
  onUploadImage: (eventId: number, file: File) => Promise<void>;
}

const AddEventModal = ({ onClose, onCreate, onUploadImage }: AddEventModalProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hourOptions = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, "0"));
  const minuteOptions = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];
  const toDateInputValue = (date: Date) => date.toISOString().slice(0, 10);
  const today = new Date();
  const todayDate = toDateInputValue(today);

  const buildDateTime = (dateValue: string, hourValue: string, minuteValue: string): Date | null => {
    if (!dateValue || hourValue === "" || minuteValue === "") return null;

    const parsed = new Date(`${dateValue}T${hourValue}:${minuteValue}:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const [functionName, setFunctionName] = useState("");
  const [functionDescription, setFunctionDescription] = useState("");
  const [functionDate, setFunctionDate] = useState("");
  const [functionStartHour, setFunctionStartHour] = useState("");
  const [functionStartMinute, setFunctionStartMinute] = useState("");
  const [functionEndDate, setFunctionEndDate] = useState("");
  const [functionEndHour, setFunctionEndHour] = useState("");
  const [functionEndMinute, setFunctionEndMinute] = useState("");
  const [functionVenue, setFunctionVenue] = useState("");
  const [category, setCategory] = useState("Other");

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [maxAttendees, setMaxAttendees] = useState("0");
  const [registrationRequired, setRegistrationRequired] = useState(false);
  const [registrationDeadlineDate, setRegistrationDeadlineDate] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [showOnHomePage, setShowOnHomePage] = useState(false);

  const [creating, setCreating] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      setError("Please select a valid image file (JPEG, PNG, WebP, or GIF).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10MB.");
      return;
    }

    setSelectedImage(file);
    setError("");

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCreate = async () => {
    if (!functionName.trim() || !functionDate || functionStartHour === "" || functionStartMinute === "" || !functionVenue.trim()) {
      setError("Event name, date and venue are required.");
      return;
    }

    const startDateTime = buildDateTime(functionDate, functionStartHour, functionStartMinute);
    if (!startDateTime) {
      setError("Please select a valid event start date and time.");
      return;
    }

    if (startDateTime < new Date()) {
      setError("Event start date/time cannot be in the past.");
      return;
    }

    let endDateTime: Date | null = null;
    if (functionEndDate || functionEndHour !== "" || functionEndMinute !== "") {
      if (!functionEndDate || functionEndHour === "" || functionEndMinute === "") {
        setError("Please select complete end date and time (date, hour, and minute).");
        return;
      }

      endDateTime = buildDateTime(functionEndDate, functionEndHour, functionEndMinute);
      if (!endDateTime) {
        setError("Please select a valid event end date and time.");
        return;
      }

      if (endDateTime <= startDateTime) {
        setError("Event end date/time must be after the start date/time.");
        return;
      }
    }

    let registrationDeadlineDateTime: Date | null = null;
    if (registrationRequired) {
      if (!registrationDeadlineDate) {
        setError("Registration deadline is required when registration is enabled.");
        return;
      }

      registrationDeadlineDateTime = new Date(`${registrationDeadlineDate}T23:59:00`);

      if (!registrationDeadlineDateTime) {
        setError("Please select a valid registration deadline.");
        return;
      }

      if (registrationDeadlineDateTime < new Date()) {
        setError("Registration deadline cannot be in the past.");
        return;
      }

      if (registrationDeadlineDateTime >= startDateTime) {
        setError("Registration deadline must be before event start date/time.");
        return;
      }
    }

    setCreating(true);
    setError("");

    try {
      const createdEvent = await onCreate({
        name: functionName.trim(),
        description: functionDescription.trim(),
        eventDate: startDateTime.toISOString(),
        endDate: endDateTime ? endDateTime.toISOString() : undefined,
        venue: functionVenue.trim(),
        category,
        maxAttendees: parseInt(maxAttendees) || 0,
        registrationRequired,
        registrationDeadline: registrationDeadlineDateTime
          ? registrationDeadlineDateTime.toISOString()
          : undefined,
        isFeatured,
        isPublic,
        showOnHomePage: isPublic && showOnHomePage,
        activities: [],
      });

      if (selectedImage && createdEvent?.id) {
        setUploadingImage(true);
        try {
          await onUploadImage(createdEvent.id, selectedImage);
        } catch (imgErr: any) {
          console.error("Image upload failed:", imgErr);
        }
        setUploadingImage(false);
      }

      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to create event.");
    } finally {
      setCreating(false);
      setUploadingImage(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-violet-600 to-purple-600 text-white px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <PartyPopper className="h-6 w-6" />
            <h2 className="text-xl font-bold">Create New Event</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-140px)] p-6 space-y-6">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
              {error}
            </div>
          )}

          {/* Image Upload */}
          <div className="border border-dashed border-violet-300 rounded-xl p-4 bg-gradient-to-br from-violet-50/50 to-purple-50/50">
            <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-violet-600" />
              Event Cover Image
            </h4>

            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Event preview"
                  className="w-full h-40 object-cover rounded-lg shadow-md"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-violet-200 rounded-lg p-6 text-center cursor-pointer hover:border-violet-400 hover:bg-violet-50/50 transition-all"
              >
                <Upload className="h-8 w-8 text-violet-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-foreground">
                  Click to upload event image
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  JPEG, PNG, WebP or GIF (Max 10MB)
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageSelect}
              className="hidden"
            />
          </div>

          {/* Basic Details */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">
                Event Name *
              </label>
              <input
                value={functionName}
                onChange={(e) => setFunctionName(e.target.value)}
                placeholder="e.g., Christmas Celebration"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Venue *
              </label>
              <input
                value={functionVenue}
                onChange={(e) => setFunctionVenue(e.target.value)}
                placeholder="e.g., Main Hall"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Start Date & Time *
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={functionDate}
                  min={todayDate}
                  onChange={(e) => setFunctionDate(e.target.value)}
                  className="col-span-1 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <select
                  value={functionStartHour}
                  onChange={(e) => setFunctionStartHour(e.target.value)}
                  className="h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Hour</option>
                  {hourOptions.map((hour) => (
                    <option key={hour} value={hour}>{hour}</option>
                  ))}
                </select>
                <select
                  value={functionStartMinute}
                  onChange={(e) => setFunctionStartMinute(e.target.value)}
                  className="h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Minute</option>
                  {minuteOptions.map((minute) => (
                    <option key={minute} value={minute}>{minute}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                End Date & Time
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={functionEndDate}
                  min={functionDate || todayDate}
                  onChange={(e) => setFunctionEndDate(e.target.value)}
                  className="col-span-1 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <select
                  value={functionEndHour}
                  onChange={(e) => setFunctionEndHour(e.target.value)}
                  className="h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Hour</option>
                  {hourOptions.map((hour) => (
                    <option key={hour} value={hour}>{hour}</option>
                  ))}
                </select>
                <select
                  value={functionEndMinute}
                  onChange={(e) => setFunctionEndMinute(e.target.value)}
                  className="h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Minute</option>
                  {minuteOptions.map((minute) => (
                    <option key={minute} value={minute}>{minute}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">
                Description
              </label>
              <textarea
                value={functionDescription}
                onChange={(e) => setFunctionDescription(e.target.value)}
                placeholder="Brief description of the event..."
                rows={3}
                className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Registration Settings */}
          <div className="border border-border rounded-lg p-4 bg-muted/30">
            <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-600" />
              Registration Settings
            </h4>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-foreground">
                    Registration Required
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Users must register to attend
                  </p>
                </div>
                <Switch
                  checked={registrationRequired}
                  onCheckedChange={setRegistrationRequired}
                />
              </div>

              {registrationRequired && (
                <div className="grid md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="text-sm font-medium text-foreground">
                      Max Attendees
                    </label>
                    <input
                      type="number"
                      value={maxAttendees}
                      onChange={(e) => setMaxAttendees(e.target.value)}
                      min="0"
                      placeholder="0 = unlimited"
                      className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">
                      Registration Deadline
                    </label>
                    <input
                      type="date"
                      value={registrationDeadlineDate}
                      min={todayDate}
                      max={functionDate || undefined}
                      onChange={(e) => setRegistrationDeadlineDate(e.target.value)}
                      className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Visibility Settings */}
          <div className="border border-border rounded-lg p-4 bg-muted/30">
            <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Globe className="h-4 w-4 text-violet-600" />
              Visibility Settings
            </h4>
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-1">
                    <Globe className="h-3 w-3" /> Public Event
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Visible on landing page
                  </p>
                </div>
                <Switch
                  checked={isPublic}
                  onCheckedChange={(checked) => {
                    setIsPublic(checked);
                    if (!checked) {
                      setShowOnHomePage(false);
                    }
                  }}
                />
              </div>
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-1">
                    <Star className="h-3 w-3" /> Featured Event
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Highlight on homepage
                  </p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-1">
                    <Home className="h-3 w-3" /> Show on Home Page
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Adds this event and its urgent requests to the home page
                  </p>
                </div>
                <Switch
                  checked={showOnHomePage}
                  onCheckedChange={setShowOnHomePage}
                  disabled={!isPublic}
                />
              </div>
            </div>
            {!isPublic && (
              <p className="mt-3 text-xs text-muted-foreground">
                Make the event public first before enabling home page display.
              </p>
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
            disabled={
              creating ||
              uploadingImage ||
              !functionName.trim() ||
              !functionVenue.trim() ||
              !functionDate ||
              functionStartHour === "" ||
              functionStartMinute === ""
            }
            className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white"
          >
            {creating || uploadingImage ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {uploadingImage ? "Uploading..." : "Creating..."}
              </>
            ) : (
              <>
                <PartyPopper className="h-4 w-4 mr-2" />
                Create Event
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

// Edit Event Modal Component
interface EditEventModalProps {
  event: EventFunctionListItem;
  onClose: () => void;
  onUpdate: (payload: UpdateEventFunctionPayload) => Promise<void>;
  onUploadImage: (eventId: number, file: File) => Promise<void>;
}

const EditEventModal = ({ event, onClose, onUpdate, onUploadImage }: EditEventModalProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toDateInputValue = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const [functionName, setFunctionName] = useState(event.name);
  const [functionDescription, setFunctionDescription] = useState(event.description || "");
  const [functionDate, setFunctionDate] = useState(
    new Date(event.eventDate).toISOString().slice(0, 16)
  );
  const [functionEndDate, setFunctionEndDate] = useState(
    event.endDate ? new Date(event.endDate).toISOString().slice(0, 16) : ""
  );
  const [functionVenue, setFunctionVenue] = useState(event.venue);
  const [category, setCategory] = useState(event.category);
  const [maxAttendees, setMaxAttendees] = useState(event.maxAttendees?.toString() || "0");
  const [registrationRequired, setRegistrationRequired] = useState(event.registrationRequired ?? false);
  const [registrationDeadline, setRegistrationDeadline] = useState(
    event.registrationDeadline ? toDateInputValue(new Date(event.registrationDeadline)) : ""
  );
  const [isFeatured, setIsFeatured] = useState(event.isFeatured || false);
  const [isPublic, setIsPublic] = useState(event.isPublic !== false);
  const [showOnHomePage, setShowOnHomePage] = useState(event.showOnHomePage === true);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(event.imageUrl || null);
  const [updating, setUpdating] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      setError("Please select a valid image file (JPEG, PNG, WebP, or GIF).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10MB.");
      return;
    }

    setSelectedImage(file);
    setError("");

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpdate = async () => {
    if (!functionName || !functionDate || !functionVenue) {
      setError("Event name, date and venue are required.");
      return;
    }

    const startDateTime = new Date(functionDate);
    if (Number.isNaN(startDateTime.getTime())) {
      setError("Please select a valid event start date and time.");
      return;
    }

    if (registrationRequired) {
      if (!registrationDeadline) {
        setError("Registration deadline is required when registration is enabled.");
        return;
      }

      const registrationDeadlineDateTime = new Date(`${registrationDeadline}T23:59:00`);
      if (Number.isNaN(registrationDeadlineDateTime.getTime())) {
        setError("Please select a valid registration deadline.");
        return;
      }

      if (registrationDeadlineDateTime < new Date()) {
        setError("Registration deadline cannot be in the past.");
        return;
      }

      if (registrationDeadlineDateTime >= startDateTime) {
        setError("Registration deadline must be before event start date/time.");
        return;
      }
    }

    setUpdating(true);
    setError("");

    try {
      await onUpdate({
        name: functionName,
        description: functionDescription,
        eventDate: new Date(functionDate).toISOString(),
        endDate: functionEndDate ? new Date(functionEndDate).toISOString() : undefined,
        venue: functionVenue,
        category,
        maxAttendees: parseInt(maxAttendees) || 0,
        registrationRequired,
        registrationDeadline: registrationRequired && registrationDeadline
          ? new Date(`${registrationDeadline}T23:59:00`).toISOString()
          : undefined,
        isFeatured,
        isPublic,
        showOnHomePage: isPublic && showOnHomePage,
      });

      if (selectedImage) {
        setUploadingImage(true);
        try {
          await onUploadImage(event.id, selectedImage);
        } catch (imgErr: any) {
          console.error("Image upload failed:", imgErr);
        }
        setUploadingImage(false);
      }

      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to update event.");
    } finally {
      setUpdating(false);
      setUploadingImage(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="sticky top-0 bg-gradient-to-r from-violet-600 to-purple-600 text-white px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <Edit2 className="h-6 w-6" />
            <h2 className="text-xl font-bold">Edit Event</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto max-h-[calc(90vh-140px)] p-6 space-y-6">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
              {error}
            </div>
          )}

          <div className="border border-dashed border-violet-300 rounded-xl p-4 bg-gradient-to-br from-violet-50/50 to-purple-50/50">
            <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-violet-600" />
              Event Cover Image
            </h4>

            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Event preview"
                  className="w-full h-40 object-cover rounded-lg shadow-md"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-violet-200 rounded-lg p-6 text-center cursor-pointer hover:border-violet-400 hover:bg-violet-50/50 transition-all"
              >
                <Upload className="h-8 w-8 text-violet-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-foreground">
                  Click to upload event image
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  JPEG, PNG, WebP or GIF (Max 10MB)
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageSelect}
              className="hidden"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Event Name *</label>
              <input
                value={functionName}
                onChange={(e) => setFunctionName(e.target.value)}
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
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Venue *</label>
              <input
                value={functionVenue}
                onChange={(e) => setFunctionVenue(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Start Date & Time *</label>
              <input
                type="datetime-local"
                value={functionDate}
                onChange={(e) => setFunctionDate(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">End Date & Time</label>
              <input
                type="datetime-local"
                value={functionEndDate}
                onChange={(e) => setFunctionEndDate(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">Description</label>
              <textarea
                value={functionDescription}
                onChange={(e) => setFunctionDescription(e.target.value)}
                rows={3}
                className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <div className="border border-border rounded-lg p-4 bg-muted/30">
            <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-600" />
              Registration Settings
            </h4>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-foreground">
                    Registration Required
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Users must register to attend
                  </p>
                </div>
                <Switch
                  checked={registrationRequired}
                  onCheckedChange={setRegistrationRequired}
                />
              </div>

              {registrationRequired && (
                <div className="grid md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="text-sm font-medium text-foreground">Max Attendees</label>
                    <input
                      type="number"
                      min="0"
                      value={maxAttendees}
                      onChange={(e) => setMaxAttendees(e.target.value)}
                      className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Registration Deadline</label>
                    <input
                      type="date"
                      value={registrationDeadline}
                      onChange={(e) => setRegistrationDeadline(e.target.value)}
                      className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="border border-border rounded-lg p-4 bg-muted/30">
            <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Globe className="h-4 w-4 text-violet-600" />
              Visibility Settings
            </h4>
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-1">
                    <Globe className="h-3 w-3" /> Public Event
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Visible on landing page
                  </p>
                </div>
                <Switch
                  checked={isPublic}
                  onCheckedChange={(checked) => {
                    setIsPublic(checked);
                    if (!checked) {
                      setShowOnHomePage(false);
                    }
                  }}
                />
              </div>
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-1">
                    <Star className="h-3 w-3" /> Featured Event
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Highlight on homepage
                  </p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-1">
                    <Home className="h-3 w-3" /> Show on Home Page
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Home page cards and urgent request panels can feature this event
                  </p>
                </div>
                <Switch
                  checked={showOnHomePage}
                  onCheckedChange={setShowOnHomePage}
                  disabled={!isPublic}
                />
              </div>
            </div>
            {!isPublic && (
              <p className="mt-3 text-xs text-muted-foreground">
                Home page display is only available for public events.
              </p>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 bg-card border-t border-border px-6 py-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={updating}>
            Cancel
          </Button>
          <Button
            onClick={handleUpdate}
            disabled={updating || uploadingImage || !functionName || !functionDate || !functionVenue}
            className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white"
          >
            {updating || uploadingImage ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {uploadingImage ? "Uploading..." : "Updating..."}
              </>
            ) : (
              <>
                <Check className="h-4 w-4 mr-2" />
                Update Event
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

// Delete Confirmation Modal Component
interface DeleteConfirmModalProps {
  eventName: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

const DeleteConfirmModal = ({ eventName, onConfirm, onCancel }: DeleteConfirmModalProps) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />

      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="bg-red-50 dark:bg-red-950/20 border-b border-red-200 dark:border-red-900/30 px-6 py-6 flex items-start gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex-shrink-0">
            <AlertTriangle className="h-6 w-6 text-red-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-foreground">Delete Event</h3>
            <p className="text-sm text-muted-foreground mt-1">
              This action cannot be undone.
            </p>
          </div>
          <button
            onClick={onCancel}
            className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-foreground" />
          </button>
        </div>

        <div className="px-6 py-6 space-y-4">
          <div className="bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-900/30 p-4">
            <p className="text-sm text-foreground">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-red-600">"{eventName}"</span>?
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              All associated activities, registrations, and volunteer assignments will also be deleted.
            </p>
          </div>
        </div>

        <div className="bg-card border-t border-border px-6 py-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Event
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EventsPage;
