import { useState } from "react";
import { Plus, PartyPopper, Trash2, Calendar } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CreateEventActivityPayload } from "../../../types/eventManagement";

interface EventCreationProps {
  onCreate: (payload: {
    name: string;
    description: string;
    eventDate: string;
    venue: string;
    activities: CreateEventActivityPayload[];
  }) => Promise<void>;
}

export const EventCreation = ({ onCreate }: EventCreationProps) => {
  const [functionName, setFunctionName] = useState('');
  const [functionDescription, setFunctionDescription] = useState('');
  const [functionDate, setFunctionDate] = useState('');
  const [functionVenue, setFunctionVenue] = useState('');

  const [activityName, setActivityName] = useState('');
  const [activityCategory, setActivityCategory] = useState('');
  const [activityDescription, setActivityDescription] = useState('');
  const [activityStart, setActivityStart] = useState('');
  const [activityEnd, setActivityEnd] = useState('');
  
  const [volunteerRole, setVolunteerRole] = useState('');
  const [volunteerNotes, setVolunteerNotes] = useState('');
  const [volunteerCount, setVolunteerCount] = useState('1');

  const [activitiesDraft, setActivitiesDraft] = useState<CreateEventActivityPayload[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const addActivityDraft = () => {
    if (!activityName || !activityCategory || !activityStart || !activityEnd) {
      setError('Activity name, category, start and end time are required.');
      return;
    }

    const volunteers = volunteerRole
      ? [{
          roleName: volunteerRole,
          notes: volunteerNotes,
          neededCount: Math.max(1, Number(volunteerCount || 1))
        }]
      : [];

    setActivitiesDraft((prev) => [
      ...prev,
      {
        name: activityName,
        category: activityCategory,
        description: activityDescription,
        startTime: new Date(activityStart).toISOString(),
        endTime: new Date(activityEnd).toISOString(),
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
    if (!functionName || !functionDate || !functionVenue) {
      setError('Function name, date and venue are required.');
      return;
    }

    setCreating(true);
    setError('');
    
    try {
      await onCreate({
        name: functionName,
        description: functionDescription,
        eventDate: new Date(functionDate).toISOString(),
        venue: functionVenue,
        activities: activitiesDraft,
      });

      // Reset entire form
      setFunctionName('');
      setFunctionDescription('');
      setFunctionDate('');
      setFunctionVenue('');
      setActivitiesDraft([]);
    } catch (err: any) {
      setError(err?.message || 'Failed to create event function.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
          {error}
        </div>
      )}

      {/* Main Function Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PartyPopper className="text-violet-600" size={20} />
            Create Event Function
          </CardTitle>
          <CardDescription>
            Create a university function like "Christmas Celebration" with multiple activities and volunteer roles
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Function Details */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Function Name *</label>
              <input
                value={functionName}
                onChange={(e) => setFunctionName(e.target.value)}
                placeholder="e.g., Christmas Celebration"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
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
              <label className="text-sm font-medium text-foreground">Event Date & Time *</label>
              <input
                type="datetime-local"
                value={functionDate}
                onChange={(e) => setFunctionDate(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Description</label>
              <input
                value={functionDescription}
                onChange={(e) => setFunctionDescription(e.target.value)}
                placeholder="Brief description of the function"
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Activity Card */}
      <Card className="border-violet-200 bg-gradient-to-br from-violet-50/50 to-purple-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="text-violet-600" size={18} />
            Add Activity to Function
          </CardTitle>
          <CardDescription>
            Add sub-events like Group Song, Dance Performance, or Decoration with volunteer opportunities
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Activity Details */}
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
              <label className="text-sm font-medium text-foreground">Category *</label>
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
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">End Time *</label>
              <input
                type="datetime-local"
                value={activityEnd}
                onChange={(e) => setActivityEnd(e.target.value)}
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

          {/* Volunteer Opportunity (Optional) */}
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
            <CardDescription>Review activities before creating the function</CardDescription>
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
                      {new Date(activity.startTime).toLocaleString()} → {new Date(activity.endTime).toLocaleTimeString()}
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

      {/* Create Function Button */}
      <Card className="bg-gradient-to-br from-violet-500 to-purple-600 text-white border-none">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-lg">Ready to Create?</h3>
              <p className="text-sm text-violet-100">
                {activitiesDraft.length} {activitiesDraft.length === 1 ? 'activity' : 'activities'} will be added to this function
              </p>
            </div>
            <Button 
              onClick={handleCreate} 
              disabled={creating || !functionName || !functionDate || !functionVenue}
              size="lg"
              className="bg-white text-violet-600 hover:bg-violet-50 font-semibold"
            >
              <PartyPopper className="h-5 w-5 mr-2" />
              {creating ? 'Creating...' : 'Create Event Function'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
