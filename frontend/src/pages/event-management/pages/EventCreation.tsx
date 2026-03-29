import { useState, useRef } from "react";
import { Plus, PartyPopper, Trash2, Calendar, Upload, Image as ImageIcon, X, Users, Star, Globe, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import type { CreateEventActivityPayload, CreateEventFunctionPayload, EventFunctionDetail } from "../../../types/eventManagement";
import { EVENT_CATEGORIES } from "../../../types/eventManagement";

interface EventCreationProps {
  onCreate: (payload: CreateEventFunctionPayload) => Promise<EventFunctionDetail>;
  onUploadImage: (eventId: number, file: File) => Promise<void>;
}

export const EventCreation = ({ onCreate, onUploadImage }: EventCreationProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseDateInput = (value: string): Date | null => {
    if (!value) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const toDateTimeLocalValue = (date: Date) => {
    const adjusted = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
    return adjusted.toISOString().slice(0, 16);
  };

  // Function details
  const [functionName, setFunctionName] = useState('');
  const [functionDescription, setFunctionDescription] = useState('');
  const [functionDate, setFunctionDate] = useState('');
  const [functionEndDate, setFunctionEndDate] = useState('');
  const [functionVenue, setFunctionVenue] = useState('');
  const [category, setCategory] = useState('Other');

  // Image upload
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Registration settings
  const [maxAttendees, setMaxAttendees] = useState('0');
  const [registrationRequired, setRegistrationRequired] = useState(false);
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublic, setIsPublic] = useState(true);

  // Activity form
  const [activityName, setActivityName] = useState('');
  const [activityCategory, setActivityCategory] = useState('');
  const [activityDescription, setActivityDescription] = useState('');
  const [activityStart, setActivityStart] = useState('');
  const [activityEnd, setActivityEnd] = useState('');

  // Volunteer form
  const [volunteerRole, setVolunteerRole] = useState('');
  const [volunteerNotes, setVolunteerNotes] = useState('');
  const [volunteerCount, setVolunteerCount] = useState('1');

  const [activitiesDraft, setActivitiesDraft] = useState<CreateEventActivityPayload[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const nowLocal = toDateTimeLocalValue(new Date());

  const validateActivityDraftInput = () => {
    const trimmedName = activityName.trim();
    const trimmedCategory = activityCategory.trim();
    const trimmedRole = volunteerRole.trim();
    const neededCount = Number(volunteerCount || 1);
    const start = parseDateInput(activityStart);
    const end = parseDateInput(activityEnd);
    const eventStart = parseDateInput(functionDate);
    const eventEnd = parseDateInput(functionEndDate);

    if (!trimmedName || !trimmedCategory || !activityStart || !activityEnd) {
      return 'Activity name, category, start and end time are required.';
    }

    if (!start || !end) {
      return 'Please provide valid activity start and end times.';
    }

    if (end <= start) {
      return 'Activity end time must be after start time.';
    }

    if (eventStart && start < eventStart) {
      return 'Activity start time cannot be earlier than event start time.';
    }

    if (eventEnd && end > eventEnd) {
      return 'Activity end time cannot be later than event end time.';
    }

    if (trimmedRole && (!Number.isInteger(neededCount) || neededCount < 1 || neededCount > 200)) {
      return 'Volunteer needed count must be a whole number between 1 and 200.';
    }

    return null;
  };

  const validateEventForm = () => {
    const trimmedName = functionName.trim();
    const trimmedVenue = functionVenue.trim();
    const start = parseDateInput(functionDate);
    const end = parseDateInput(functionEndDate);
    const deadline = parseDateInput(registrationDeadline);
    const parsedMaxAttendees = Number(maxAttendees);

    if (!trimmedName || !functionDate || !trimmedVenue) {
      return 'Event name, date and venue are required.';
    }

    if (!start) {
      return 'Please provide a valid event start date and time.';
    }

    if (start < new Date()) {
      return 'Event start date and time cannot be in the past.';
    }

    if (end && end <= start) {
      return 'Event end date and time must be after start date and time.';
    }

    if (!Number.isFinite(parsedMaxAttendees) || parsedMaxAttendees < 0 || parsedMaxAttendees > 10000 || !Number.isInteger(parsedMaxAttendees)) {
      return 'Max attendees must be a whole number between 0 and 10000.';
    }

    if (registrationRequired) {
      if (!registrationDeadline || !deadline) {
        return 'Registration deadline is required when registration is enabled.';
      }

      if (deadline < new Date()) {
        return 'Registration deadline cannot be in the past.';
      }

      if (deadline >= start) {
        return 'Registration deadline must be earlier than the event start time.';
      }
    }

    for (let i = 0; i < activitiesDraft.length; i += 1) {
      const activity = activitiesDraft[i];
      const activityStart = new Date(activity.startTime);
      const activityEnd = new Date(activity.endTime);

      if (Number.isNaN(activityStart.getTime()) || Number.isNaN(activityEnd.getTime())) {
        return `Activity ${i + 1} has an invalid start or end time.`;
      }

      if (activityEnd <= activityStart) {
        return `Activity ${i + 1} end time must be after start time.`;
      }

      if (activityStart < start) {
        return `Activity ${i + 1} starts before the event start time.`;
      }

      if (end && activityEnd > end) {
        return `Activity ${i + 1} ends after the event end time.`;
      }

      for (let j = 0; j < activity.volunteerOpportunities.length; j += 1) {
        const volunteer = activity.volunteerOpportunities[j];
        if (!volunteer.roleName.trim()) {
          return `Activity ${i + 1} has a volunteer role with an empty name.`;
        }

        if (!Number.isInteger(volunteer.neededCount) || volunteer.neededCount < 1 || volunteer.neededCount > 200) {
          return `Activity ${i + 1} volunteer needed count must be between 1 and 200.`;
        }
      }
    }

    return null;
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, WebP, or GIF).');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be less than 10MB.');
      return;
    }

    setSelectedImage(file);
    setError('');

    // Create preview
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
      fileInputRef.current.value = '';
    }
  };

  const addActivityDraft = () => {
    const validationError = validateActivityDraftInput();
    if (validationError) {
      setError(validationError);
      return;
    }

    const activityStartDate = parseDateInput(activityStart)!;
    const activityEndDate = parseDateInput(activityEnd)!;
    const neededCount = Number(volunteerCount || 1);
    const trimmedRole = volunteerRole.trim();

    const volunteers = trimmedRole
      ? [{
          roleName: trimmedRole,
          notes: volunteerNotes.trim(),
          neededCount
        }]
      : [];

    setActivitiesDraft((prev) => [
      ...prev,
      {
        name: activityName.trim(),
        category: activityCategory.trim(),
        description: activityDescription.trim(),
        startTime: activityStartDate.toISOString(),
        endTime: activityEndDate.toISOString(),
        activityType: 'Group' as const,
        maxParticipants: 0,
        volunteerOpportunities: volunteers,
      },
    ]);

    // Reset activity form
    setActivityName('');
    setActivityCategory('');
    setActivityDescription('');
    setActivityStart('');
    setActivityEnd('');
    setVolunteerRole('');
    setVolunteerNotes('');
    setVolunteerCount('1');
    setError('');
  };

  const removeActivity = (index: number) => {
    setActivitiesDraft((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    const validationError = validateEventForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    const startDate = parseDateInput(functionDate)!;
    const endDate = parseDateInput(functionEndDate);
    const deadlineDate = parseDateInput(registrationDeadline);
    const parsedMaxAttendees = Number(maxAttendees);

    setCreating(true);
    setError('');
    setSuccess('');

    try {
      // Step 1: Create the event
      const createdEvent = await onCreate({
        name: functionName.trim(),
        description: functionDescription.trim(),
        eventDate: startDate.toISOString(),
        endDate: endDate ? endDate.toISOString() : undefined,
        venue: functionVenue.trim(),
        category,
        maxAttendees: registrationRequired ? parsedMaxAttendees : 0,
        registrationRequired,
        registrationDeadline: registrationRequired && deadlineDate ? deadlineDate.toISOString() : undefined,
        isFeatured,
        isPublic,
        activities: activitiesDraft,
      });

      // Step 2: Upload image if selected
      if (selectedImage && createdEvent?.id) {
        setUploadingImage(true);
        try {
          await onUploadImage(createdEvent.id, selectedImage);
        } catch (imgErr: any) {
          console.error('Image upload failed:', imgErr);
          setSuccess(`Event created successfully! (Image upload failed: ${imgErr?.message || 'Unknown error'})`);
        }
        setUploadingImage(false);
      }

      if (!success) {
        setSuccess('Event created successfully!');
      }

      // Reset entire form
      setFunctionName('');
      setFunctionDescription('');
      setFunctionDate('');
      setFunctionEndDate('');
      setFunctionVenue('');
      setCategory('Other');
      setMaxAttendees('0');
      setRegistrationRequired(false);
      setRegistrationDeadline('');
      setIsFeatured(false);
      setIsPublic(true);
      setActivitiesDraft([]);
      setSelectedImage(null);
      setImagePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to create event.');
    } finally {
      setCreating(false);
      setUploadingImage(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-300 bg-green-50 text-green-700 px-4 py-3">
          {success}
        </div>
      )}

      {/* Main Function Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PartyPopper className="text-violet-600" size={20} />
            Create Event
          </CardTitle>
          <CardDescription>
            Create a university event with images, registration, and activities
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Event Image Upload */}
          <div className="border border-dashed border-violet-300 rounded-xl p-6 bg-gradient-to-br from-violet-50/50 to-purple-50/50">
            <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-violet-600" />
              Event Cover Image
            </h4>

            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Event preview"
                  className="w-full h-48 object-cover rounded-lg shadow-md"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors shadow-lg"
                >
                  <X size={16} />
                </button>
                <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                  {selectedImage?.name} ({((selectedImage?.size || 0) / 1024 / 1024).toFixed(2)} MB)
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-violet-200 rounded-lg p-8 text-center cursor-pointer hover:border-violet-400 hover:bg-violet-50/50 transition-all"
              >
                <Upload className="h-10 w-10 text-violet-400 mx-auto mb-3" />
                <p className="text-sm font-medium text-foreground mb-1">
                  Click to upload event image
                </p>
                <p className="text-xs text-muted-foreground">
                  JPEG, PNG, WebP or GIF (Max 10MB)
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Recommended: 1200 x 630 pixels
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

            {!imagePreview && (
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 w-full"
              >
                <Upload className="h-4 w-4 mr-2" />
                Select Image
              </Button>
            )}
          </div>

          {/* Basic Details */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Event Name *</label>
              <input
                value={functionName}
                onChange={(e) => setFunctionName(e.target.value)}
                placeholder="e.g., Christmas Celebration"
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
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Venue *</label>
              <input
                value={functionVenue}
                onChange={(e) => setFunctionVenue(e.target.value)}
                placeholder="e.g., Main Hall"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Start Date & Time *</label>
              <input
                type="datetime-local"
                value={functionDate}
                onChange={(e) => setFunctionDate(e.target.value)}
                min={nowLocal}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">End Date & Time (optional)</label>
              <input
                type="datetime-local"
                value={functionEndDate}
                onChange={(e) => setFunctionEndDate(e.target.value)}
                min={functionDate || nowLocal}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">Description</label>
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
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-foreground">Registration Required</label>
                  <p className="text-xs text-muted-foreground">Users must register to attend</p>
                </div>
                <Switch checked={registrationRequired} onCheckedChange={setRegistrationRequired} />
              </div>

              {registrationRequired && (
                <>
                  <div>
                    <label className="text-sm font-medium text-foreground">Max Attendees</label>
                    <input
                      type="number"
                      value={maxAttendees}
                      onChange={(e) => setMaxAttendees(e.target.value)}
                      min="0"
                      placeholder="0 = unlimited"
                      className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                    <p className="text-xs text-muted-foreground mt-1">0 = unlimited seats</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Registration Deadline</label>
                    <input
                      type="datetime-local"
                      value={registrationDeadline}
                      onChange={(e) => setRegistrationDeadline(e.target.value)}
                      min={nowLocal}
                      max={functionDate || undefined}
                      className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </>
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
              <div className="flex items-center justify-between gap-6">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-1">
                    <Globe className="h-3 w-3" /> Public Event
                  </label>
                  <p className="text-xs text-muted-foreground">Visible on landing page</p>
                </div>
                <Switch checked={isPublic} onCheckedChange={setIsPublic} />
              </div>
              <div className="flex items-center justify-between gap-6">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-1">
                    <Star className="h-3 w-3" /> Featured Event
                  </label>
                  <p className="text-xs text-muted-foreground">Highlight on homepage</p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Activity Card */}
      <Card className="border-violet-200 bg-gradient-to-br from-violet-50/50 to-purple-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="text-violet-600" size={18} />
            Add Activity to Event
          </CardTitle>
          <CardDescription>
            Add sub-events like Group Song, Dance Performance, or Decoration with volunteer opportunities
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-foreground">Activity Name *</label>
              <input
                value={activityName}
                onChange={(e) => setActivityName(e.target.value)}
                placeholder="e.g., Group Song, Dance, Decoration"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Activity Category *</label>
              <input
                value={activityCategory}
                onChange={(e) => setActivityCategory(e.target.value)}
                placeholder="e.g., Performance, Setup, Entertainment"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Start Time *</label>
              <input
                type="datetime-local"
                value={activityStart}
                onChange={(e) => setActivityStart(e.target.value)}
                min={functionDate || nowLocal}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">End Time *</label>
              <input
                type="datetime-local"
                value={activityEnd}
                onChange={(e) => setActivityEnd(e.target.value)}
                min={activityStart || functionDate || nowLocal}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Activity Description</label>
            <textarea
              value={activityDescription}
              onChange={(e) => setActivityDescription(e.target.value)}
              rows={2}
              placeholder="Describe what happens in this activity..."
              className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          {/* Volunteer Opportunity */}
          <div className="border border-border rounded-lg p-4 bg-background">
            <h4 className="font-medium text-foreground mb-3 text-sm">Volunteer Opportunity (Optional)</h4>
            <div className="grid md:grid-cols-3 gap-3">
              <div>
                <label className="text-sm font-medium text-foreground">Role Name</label>
                <input
                  value={volunteerRole}
                  onChange={(e) => setVolunteerRole(e.target.value)}
                  placeholder="e.g., Performer, Helper"
                  className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Needed Count</label>
                <input
                  type="number"
                  value={volunteerCount}
                  onChange={(e) => setVolunteerCount(e.target.value)}
                  min="1"
                  className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Notes</label>
                <input
                  value={volunteerNotes}
                  onChange={(e) => setVolunteerNotes(e.target.value)}
                  placeholder="Additional info"
                  className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>
          </div>

          <Button onClick={addActivityDraft} variant="outline" className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" /> Add Activity to Draft
          </Button>
        </CardContent>
      </Card>

      {/* Activities Draft List */}
      {activitiesDraft.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="text-blue-600" size={20} />
              Activities Draft ({activitiesDraft.length})
            </CardTitle>
            <CardDescription>Review activities before creating the event</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activitiesDraft.map((activity, index) => (
              <div
                key={index}
                className="border border-border rounded-lg p-4 bg-card hover:shadow-md transition-shadow duration-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-foreground">{activity.name}</h4>
                      <Badge variant="secondary">{activity.category}</Badge>
                    </div>
                    {activity.description && (
                      <p className="text-sm text-muted-foreground mt-1">{activity.description}</p>
                    )}
                    <div className="text-xs text-muted-foreground mt-2">
                      {new Date(activity.startTime).toLocaleString()} - {new Date(activity.endTime).toLocaleTimeString()}
                    </div>
                    {activity.volunteerOpportunities.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {activity.volunteerOpportunities.map((vol, vIdx) => (
                          <Badge key={vIdx} className="bg-green-100 text-green-700 border-green-200">
                            {vol.roleName} ({vol.neededCount})
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => removeActivity(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Create Event Button */}
      <Card className="bg-gradient-to-br from-violet-500 to-purple-600 text-white border-none">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-lg">Ready to Create?</h3>
              <p className="text-sm text-violet-100">
                {selectedImage && '1 image • '}
                {activitiesDraft.length} {activitiesDraft.length === 1 ? 'activity' : 'activities'}
                {isFeatured && ' • Featured'}
                {registrationRequired && ` • ${maxAttendees === '0' ? 'Unlimited' : maxAttendees} seats`}
              </p>
            </div>
            <Button
              onClick={handleCreate}
              disabled={creating || uploadingImage || !functionName || !functionDate || !functionVenue}
              size="lg"
              className="bg-white text-violet-600 hover:bg-violet-50 font-semibold"
            >
              {creating || uploadingImage ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  {uploadingImage ? 'Uploading Image...' : 'Creating...'}
                </>
              ) : (
                <>
                  <PartyPopper className="h-5 w-5 mr-2" />
                  Create Event
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
