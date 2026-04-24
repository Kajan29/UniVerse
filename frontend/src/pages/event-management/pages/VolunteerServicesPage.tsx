import { useEffect, useMemo, useState } from 'react';
import { Plus, Minus, Search, Filter, Clock, Users, CheckCircle, XCircle, AlertCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import eventManagementService from '@/services/eventManagementService';
import {
  EventReviewPayload,
  EVENT_VOLUNTEER_SERVICE_TYPES,
  EventFunctionListItem,
  EventVolunteerServiceDetail,
  EventVolunteerServiceType,
} from '@/types/eventManagement';
import EventApprovalDialog from '../components/EventApprovalDialog';

type DraftServiceItem = {
  id: string;
  serviceType: EventVolunteerServiceType;
  title: string;
  description: string;
  volunteersNeeded: number;
  estimatedHours?: number;
  specialRequirements?: string;
};

const createDraftItem = (): DraftServiceItem => ({
  id: crypto.randomUUID(),
  serviceType: 'Other',
  title: '',
  description: '',
  volunteersNeeded: 1,
  estimatedHours: undefined,
  specialRequirements: '',
});

export default function VolunteerServicesPage() {
  const [events, setEvents] = useState<EventFunctionListItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [services, setServices] = useState<EventVolunteerServiceDetail[]>([]);

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingServices, setLoadingServices] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draftServices, setDraftServices] = useState<DraftServiceItem[]>([createDraftItem()]);

  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{ applicationId: number; label: string } | null>(null);
  const [reviewApprove, setReviewApprove] = useState(true);

  const selectedEventName = useMemo(
    () => events.find((e) => String(e.id) === selectedEventId)?.name ?? 'Event',
    [events, selectedEventId]
  );

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  const loadEvents = async () => {
    setLoadingEvents(true);
    setError('');
    try {
      const data = await eventManagementService.getFunctions();
      setEvents(data);
      if (data.length > 0) {
        setSelectedEventId((prev) => prev || String(data[0].id));
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load events.');
    } finally {
      setLoadingEvents(false);
    }
  };

  const loadServices = async (eventId: number) => {
    setLoadingServices(true);
    setError('');
    try {
      const data = await eventManagementService.getEventVolunteerServices(eventId);
      setServices(data);
      setSelectedServiceId((prev) => (prev && data.some((s) => s.id === prev) ? prev : data[0]?.id ?? null));
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load volunteer services.');
      setServices([]);
      setSelectedServiceId(null);
    } finally {
      setLoadingServices(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (!selectedEventId) {
      setServices([]);
      setSelectedServiceId(null);
      return;
    }
    loadServices(Number(selectedEventId));
  }, [selectedEventId]);

  const filteredServices = useMemo(
    () =>
      services.filter((service) => {
        const matchesSearch =
          service.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          service.description.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = filterStatus === 'all' || service.status === filterStatus;
        const matchesType = filterType === 'all' || service.serviceType === filterType;
        return matchesSearch && matchesStatus && matchesType;
      }),
    [services, searchTerm, filterStatus, filterType]
  );

  const totalPendingApplications = useMemo(
    () => services.reduce((sum, s) => sum + s.applications.filter((a) => a.status === 'Pending').length, 0),
    [services]
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Open':
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case 'Filled':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'Closed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Open':
        return 'bg-yellow-100 text-yellow-800';
      case 'Filled':
        return 'bg-green-100 text-green-800';
      case 'Closed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const resetDraftServices = () => {
    setDraftServices([createDraftItem()]);
  };

  const addDraftService = () => {
    setDraftServices((prev) => [...prev, createDraftItem()]);
  };

  const duplicateDraftService = (id: string) => {
    setDraftServices((prev) => {
      const source = prev.find((item) => item.id === id);
      if (!source) return prev;
      return [...prev, { ...source, id: crypto.randomUUID() }];
    });
  };

  const removeDraftService = (id: string) => {
    setDraftServices((prev) => (prev.length === 1 ? prev : prev.filter((item) => item.id !== id)));
  };

  const updateDraftService = (id: string, patch: Partial<DraftServiceItem>) => {
    setDraftServices((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleCreateServices = async () => {
    if (!selectedEventId) {
      setError('Please select an event first.');
      return;
    }

    for (const item of draftServices) {
      if (!item.title.trim()) {
        setError('Each volunteer service needs a name.');
        return;
      }
      if (item.volunteersNeeded < 1) {
        setError('Volunteers needed must be at least 1 for each service.');
        return;
      }
    }

    setCreating(true);
    setError('');
    setSuccess('');

    try {
      await Promise.all(
        draftServices.map((item) =>
          eventManagementService.createEventVolunteerService(Number(selectedEventId), {
            serviceType: item.serviceType,
            title: item.title.trim(),
            description: item.description.trim(),
            volunteersNeeded: item.volunteersNeeded,
            estimatedHours: item.estimatedHours,
            specialRequirements: item.specialRequirements?.trim() || undefined,
          })
        )
      );

      setSuccess('Volunteer services created successfully. Students can now request to join these teams from Events page.');
      setIsCreateDialogOpen(false);
      resetDraftServices();
      await loadServices(Number(selectedEventId));
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create volunteer services.');
    } finally {
      setCreating(false);
    }
  };

  const handleReviewApplication = async (payload: EventReviewPayload) => {
    if (!reviewTarget) return;

    setReviewingId(reviewTarget.applicationId);
    setError('');
    setSuccess('');
    try {
      await eventManagementService.reviewEventVolunteerServiceApplication(reviewTarget.applicationId, payload);
      setSuccess(payload.approve ? 'Volunteer request approved.' : 'Volunteer request rejected.');
      await loadServices(Number(selectedEventId));
      setReviewTarget(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to review volunteer request.');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Volunteer Services</h1>
          <p className="text-gray-600 mt-1">
            Create event-level volunteer service requests and review student applications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={selectedEventId} onValueChange={setSelectedEventId}>
            <SelectTrigger className="w-[260px]">
              <SelectValue placeholder={loadingEvents ? 'Loading events...' : 'Select event'} />
            </SelectTrigger>
            <SelectContent>
              {events.map((event) => (
                <SelectItem key={event.id} value={String(event.id)}>
                  {event.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" disabled={!selectedEventId || loadingEvents}>
                <Plus className="w-4 h-4" />
                Add Services
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl">
              <DialogHeader>
                <DialogTitle>Create Volunteer Services</DialogTitle>
                <DialogDescription>
                  Create multiple volunteer services for {selectedEventName}. Add as many service rows as needed.
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg border bg-blue-50/60 p-3 text-sm text-blue-900">
                Selected event: <span className="font-semibold">{selectedEventName}</span>
              </div>

              <div className="rounded-lg border bg-slate-50 p-3">
                <p className="text-xs text-slate-600">Summary</p>
                <p className="text-sm font-medium text-slate-900">
                  {draftServices.length} service{draftServices.length > 1 ? 's' : ''} · Total members needed: {draftServices.reduce((sum, item) => sum + item.volunteersNeeded, 0)}
                </p>
              </div>

              <div className="max-h-[60vh] overflow-y-auto pr-1 space-y-4">
                {draftServices.map((item, index) => (
                  <div key={item.id} className="rounded-lg border p-4 space-y-3 bg-gray-50">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-gray-800">Service #{index + 1}</p>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => duplicateDraftService(item.id)}>
                          <Plus className="w-4 h-4 mr-1" /> Duplicate
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => removeDraftService(item.id)}
                          disabled={draftServices.length === 1}
                        >
                          <Trash2 className="w-4 h-4 mr-1" /> Remove
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Service Type</label>
                        <Select
                          value={item.serviceType}
                          onValueChange={(value) =>
                            updateDraftService(item.id, { serviceType: value as EventVolunteerServiceType })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EVENT_VOLUNTEER_SERVICE_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>
                                {type}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Members Needed</label>
                        <div className="flex items-center gap-2">
                          <Button
                            size="icon"
                            type="button"
                            variant="outline"
                            onClick={() => updateDraftService(item.id, { volunteersNeeded: Math.max(1, item.volunteersNeeded - 1) })}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <Input
                            type="number"
                            min={1}
                            value={item.volunteersNeeded}
                            onChange={(e) =>
                              updateDraftService(item.id, {
                                volunteersNeeded: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                          />
                          <Button
                            size="icon"
                            type="button"
                            variant="outline"
                            onClick={() => updateDraftService(item.id, { volunteersNeeded: item.volunteersNeeded + 1 })}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Volunteer Service Name *</label>
                      <Input
                        value={item.title}
                        onChange={(e) => updateDraftService(item.id, { title: e.target.value })}
                        placeholder="e.g., Main Gate Security Team"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <Textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) => updateDraftService(item.id, { description: e.target.value })}
                        placeholder="Describe responsibilities for this team"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Hours (optional)</label>
                        <Input
                          type="number"
                          min={1}
                          value={item.estimatedHours ?? ''}
                          onChange={(e) =>
                            updateDraftService(item.id, {
                              estimatedHours: e.target.value ? Math.max(1, Number(e.target.value)) : undefined,
                            })
                          }
                          placeholder="e.g., 4"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Special Requirements (optional)</label>
                        <Input
                          value={item.specialRequirements ?? ''}
                          onChange={(e) => updateDraftService(item.id, { specialRequirements: e.target.value })}
                          placeholder="e.g., First-aid training"
                        />
                      </div>
                    </div>

                    {!item.title.trim() && (
                      <p className="text-xs text-red-600">Please enter a volunteer service name for this row.</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button type="button" variant="outline" onClick={addDraftService}>
                  <Plus className="w-4 h-4 mr-1" /> Add Another Service
                </Button>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsCreateDialogOpen(false);
                      resetDraftServices();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleCreateServices} disabled={creating}>
                    {creating ? 'Submitting...' : 'Submit Services'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-blue-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Step 1</p>
              <p className="mt-1 text-sm font-medium text-gray-900">Choose Event</p>
              <p className="mt-1 text-xs text-gray-600">
                Select one event. Every service you add will be attached to this event.
              </p>
            </div>
            <div className="rounded-lg border border-blue-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Step 2</p>
              <p className="mt-1 text-sm font-medium text-gray-900">Add Services</p>
              <p className="mt-1 text-xs text-gray-600">
                Add one or many volunteer services and set how many members each team needs.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{success}</div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-600">Total Services</p>
            <p className="text-2xl font-bold text-gray-900">{services.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-600">Open</p>
            <p className="text-2xl font-bold text-yellow-600">{services.filter((s) => s.status === 'Open').length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-600">Filled</p>
            <p className="text-2xl font-bold text-green-600">{services.filter((s) => s.status === 'Filled').length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-600">Team Members</p>
            <p className="text-2xl font-bold text-blue-600">
              {services.reduce((sum, s) => sum + s.volunteersConfirmed, 0)}/
              {services.reduce((sum, s) => sum + s.volunteersNeeded, 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-600">Pending Requests</p>
            <p className="text-2xl font-bold text-orange-600">{totalPendingApplications}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search services..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="md:w-44">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Open">Open</SelectItem>
                <SelectItem value="Filled">Filled</SelectItem>
                <SelectItem value="Closed">Closed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="md:w-56">
                <SelectValue placeholder="Service Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {EVENT_VOLUNTEER_SERVICE_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {loadingServices ? (
            <Card>
              <CardContent className="pt-10 pb-10 text-center text-gray-600">Loading volunteer services...</CardContent>
            </Card>
          ) : filteredServices.length === 0 ? (
            <Card>
              <CardContent className="pt-10 pb-10 text-center">
                <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No volunteer services found for this event</p>
              </CardContent>
            </Card>
          ) : (
            filteredServices.map((service) => {
              const filledPercentage = (service.volunteersConfirmed / service.volunteersNeeded) * 100;
              return (
                <Card
                  key={service.id}
                  className={`cursor-pointer transition-all ${
                    selectedServiceId === service.id ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:shadow-md'
                  }`}
                  onClick={() => setSelectedServiceId(service.id)}
                >
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">{service.title}</h3>
                            <Badge variant="secondary">{service.serviceType}</Badge>
                            <div className="flex items-center gap-1">
                              {getStatusIcon(service.status)}
                              <Badge className={getStatusColor(service.status)}>{service.status}</Badge>
                            </div>
                          </div>
                          <p className="text-sm text-gray-600">{service.description || 'No description provided.'}</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">
                            <Users className="w-4 h-4 inline mr-1" />
                            {service.volunteersConfirmed}/{service.volunteersNeeded}
                          </span>
                          <span className="text-gray-600">{Math.round(filledPercentage)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(filledPercentage, 100)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                        {service.estimatedHours ? (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {service.estimatedHours}h
                          </span>
                        ) : (
                          <span />
                        )}
                        <span>{new Date(service.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <div>
          {selectedService ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Volunteer Requests</CardTitle>
                <CardDescription>
                  {selectedService.applications.length} requests for {selectedService.title}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="pending" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="pending">
                      Pending ({selectedService.applications.filter((a) => a.status === 'Pending').length})
                    </TabsTrigger>
                    <TabsTrigger value="approved">
                      Approved ({selectedService.applications.filter((a) => a.status === 'Approved').length})
                    </TabsTrigger>
                    <TabsTrigger value="all">All ({selectedService.applications.length})</TabsTrigger>
                  </TabsList>

                  <TabsContent value="pending" className="space-y-3 mt-4">
                    {selectedService.applications
                      .filter((app) => app.status === 'Pending')
                      .map((app) => (
                        <div key={app.id} className="p-3 rounded-lg border bg-yellow-50 space-y-2">
                          <div>
                            <p className="font-medium text-sm text-gray-900">{app.userName}</p>
                            <p className="text-xs text-gray-600">{app.userEmail}</p>
                            {app.notes && <p className="text-xs text-gray-700 mt-1">{app.notes}</p>}
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="flex-1"
                              onClick={() => {
                                setReviewTarget({
                                  applicationId: app.id,
                                  label: `${app.userName} - ${selectedService.title}`,
                                });
                                setReviewApprove(true);
                              }}
                              disabled={reviewingId === app.id}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              onClick={() => {
                                setReviewTarget({
                                  applicationId: app.id,
                                  label: `${app.userName} - ${selectedService.title}`,
                                });
                                setReviewApprove(false);
                              }}
                              disabled={reviewingId === app.id}
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    {selectedService.applications.filter((app) => app.status === 'Pending').length === 0 && (
                      <div className="text-center py-4 text-sm text-gray-600">No pending requests</div>
                    )}
                  </TabsContent>

                  <TabsContent value="approved" className="space-y-2 mt-4">
                    {selectedService.applications
                      .filter((app) => app.status === 'Approved')
                      .map((app) => (
                        <div key={app.id} className="p-3 rounded-lg border bg-green-50">
                          <p className="font-medium text-sm text-gray-900">{app.userName}</p>
                          <p className="text-xs text-gray-600">{app.userEmail}</p>
                        </div>
                      ))}
                    {selectedService.applications.filter((app) => app.status === 'Approved').length === 0 && (
                      <div className="text-center py-4 text-sm text-gray-600">No approved members yet</div>
                    )}
                  </TabsContent>

                  <TabsContent value="all" className="space-y-2 mt-4">
                    {selectedService.applications.map((app) => (
                      <div key={app.id} className="p-3 rounded-lg border bg-gray-50">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-medium text-sm text-gray-900">{app.userName}</p>
                            <p className="text-xs text-gray-600">{app.userEmail}</p>
                          </div>
                          <Badge variant={app.status === 'Pending' ? 'outline' : 'secondary'}>{app.status}</Badge>
                        </div>
                      </div>
                    ))}
                    {selectedService.applications.length === 0 && (
                      <div className="text-center py-4 text-sm text-gray-600">No requests yet</div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-10 pb-10 text-center">
                <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Select a service to review requests</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <EventApprovalDialog
        open={reviewTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReviewTarget(null);
          }
        }}
        targetLabel={reviewTarget?.label ?? 'Volunteer request'}
        approve={reviewApprove}
        submitting={reviewTarget !== null && reviewingId === reviewTarget.applicationId}
        onSubmit={handleReviewApplication}
      />
    </div>
  );
}
