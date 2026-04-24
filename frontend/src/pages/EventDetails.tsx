import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Loader2, MapPin, Users, UserCheck, BadgeCheck, BellRing, RefreshCcw } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { eventManagementService } from '@/services/eventManagementService';
import { useAuth } from '@/context/AuthContext';
import type { EventActivity, PublicEvent } from '@/types/eventManagement';

const EventDetails = () => {
  const { id } = useParams<{ id: string }>();
  const eventId = Number(id);
  const { isAuthenticated } = useAuth();

  const [eventData, setEventData] = useState<PublicEvent | null>(null);
  const [activities, setActivities] = useState<EventActivity[]>([]);
  const [joinedMap, setJoinedMap] = useState<Record<number, boolean>>({});
  const [registrationStatus, setRegistrationStatus] = useState<null | {
    isRegistered: boolean;
    hasPendingRequest: boolean;
    status?: string;
  }>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joiningActivityId, setJoiningActivityId] = useState<number | null>(null);
  const [registeringEvent, setRegisteringEvent] = useState(false);
  const [cancelingRegistration, setCancelingRegistration] = useState(false);

  const activitySummary = useMemo(() => {
    const total = activities.length;
    const totalJoinedUsers = activities.reduce((sum, a) => sum + (a.currentParticipants || 0), 0);
    const openSlots = activities.reduce((sum, a) => {
      if (!a.maxParticipants || a.maxParticipants <= 0) return sum;
      return sum + Math.max(0, a.maxParticipants - a.currentParticipants);
    }, 0);

    return { total, totalJoinedUsers, openSlots };
  }, [activities]);

  const load = async () => {
    if (!eventId || Number.isNaN(eventId)) {
      setError('Invalid event id.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [eventRes, activitiesRes] = await Promise.all([
        eventManagementService.getPublicEventById(eventId),
        eventManagementService.getPublicEventActivities(eventId),
      ]);

      setEventData(eventRes);
      setActivities(activitiesRes);

      if (isAuthenticated && eventRes.registrationRequired) {
        try {
          const status = await eventManagementService.checkRegistrationStatus(eventId);
          setRegistrationStatus(status);
        } catch {
          setRegistrationStatus(null);
        }
      } else {
        setRegistrationStatus(null);
      }

      if (isAuthenticated && activitiesRes.length > 0) {
        const statuses = await Promise.all(
          activitiesRes.map(async (activity) => {
            try {
              const isJoined = await eventManagementService.checkActivityParticipation(activity.id);
              return [activity.id, isJoined] as const;
            } catch {
              return [activity.id, false] as const;
            }
          })
        );

        setJoinedMap(Object.fromEntries(statuses));
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load event details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [eventId, isAuthenticated]);

  const handleJoinActivity = async (activityId: number) => {
    if (!isAuthenticated) {
      window.location.href = `/login?redirect=/events/${eventId}`;
      return;
    }

    setJoiningActivityId(activityId);
    try {
      await eventManagementService.joinActivity(activityId);
      setJoinedMap((prev) => ({ ...prev, [activityId]: true }));
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to send activity join request.');
    } finally {
      setJoiningActivityId(null);
    }
  };

  const handleRegisterEvent = async () => {
    if (!isAuthenticated) {
      window.location.href = `/login?redirect=/events/${eventId}`;
      return;
    }

    if (!eventData?.registrationRequired || !eventData.registrationOpen || eventData.availableSeats === 0) {
      return;
    }

    setRegisteringEvent(true);
    try {
      const response = await eventManagementService.registerForEvent(eventId);
      setRegistrationStatus({
        isRegistered: response.status === 'Registered',
        hasPendingRequest: response.status === 'Pending',
        status: response.status,
      });
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to register for this event.');
    } finally {
      setRegisteringEvent(false);
    }
  };

  const handleCancelEventRegistration = async () => {
    if (!isAuthenticated) {
      window.location.href = `/login?redirect=/events/${eventId}`;
      return;
    }

    setCancelingRegistration(true);
    try {
      await eventManagementService.cancelRegistration(eventId);
      setRegistrationStatus({ isRegistered: false, hasPendingRequest: false });
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to cancel event registration.');
    } finally {
      setCancelingRegistration(false);
    }
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const formatTime = (dateStr: string) =>
    new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const canRegisterForEvent = Boolean(
    eventData &&
    eventData.registrationRequired &&
    eventData.registrationOpen &&
    eventData.availableSeats !== 0 &&
    !registrationStatus?.isRegistered &&
    !registrationStatus?.hasPendingRequest
  );

  const registrationLabel = registrationStatus?.isRegistered
    ? 'Approved'
    : registrationStatus?.hasPendingRequest
      ? 'Pending Approval'
      : eventData?.registrationOpen
        ? 'Registration Open'
        : 'Registration Closed';

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="py-10 bg-gradient-to-b from-blue-50 via-white to-white">
        <div className="container mx-auto px-4 space-y-6">
          <div className="flex items-center justify-between">
            <Button asChild variant="outline" className="gap-2">
              <Link to="/events">
                <ArrowLeft className="h-4 w-4" /> Back to Events
              </Link>
            </Button>
          </div>

          {loading ? (
            <div className="py-20 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</div>
          ) : eventData ? (
            <>
              <div className="rounded-2xl border bg-card p-6 md:p-8 shadow-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{eventData.category}</Badge>
                      <Badge variant="outline">{eventData.status}</Badge>
                    </div>
                    <h1 className="text-3xl font-bold text-foreground">{eventData.name}</h1>
                    <p className="text-muted-foreground max-w-3xl">{eventData.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                  <div className="rounded-lg border bg-muted/20 p-4 text-sm">
                    <p className="text-muted-foreground">Date</p>
                    <p className="font-semibold mt-1 flex items-center gap-2"><Calendar className="h-4 w-4" /> {formatDate(eventData.eventDate)}</p>
                  </div>
                  <div className="rounded-lg border bg-muted/20 p-4 text-sm">
                    <p className="text-muted-foreground">Venue</p>
                    <p className="font-semibold mt-1 flex items-center gap-2"><MapPin className="h-4 w-4" /> {eventData.venue}</p>
                  </div>
                  <div className="rounded-lg border bg-muted/20 p-4 text-sm">
                    <p className="text-muted-foreground">Activities Happening</p>
                    <p className="font-semibold mt-1 flex items-center gap-2"><Users className="h-4 w-4" /> {activitySummary.total} total activities</p>
                  </div>
                </div>
              </div>

              {eventData.registrationRequired && (
                <div className="rounded-2xl border bg-card p-6 mt-6 shadow-sm">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={registrationStatus?.isRegistered ? 'default' : 'outline'}>
                          {registrationLabel}
                        </Badge>
                        {eventData.availableSeats === -1 ? (
                          <Badge variant="secondary">Unlimited seats</Badge>
                        ) : (
                          <Badge variant="secondary">
                            {eventData.availableSeats > 0
                              ? `${eventData.availableSeats} seats available`
                              : 'Fully booked'}
                          </Badge>
                        )}
                      </div>
                      <h2 className="text-xl font-semibold text-foreground">Event Registration</h2>
                      <p className="text-sm text-muted-foreground">
                        {registrationStatus?.isRegistered
                          ? 'Your registration has been approved for this event.'
                          : registrationStatus?.hasPendingRequest
                            ? 'Your request has been submitted and is waiting for approval.'
                            : 'Register separately for this event. Capacity is checked before submission, and requests are approved by Event Management.'}
                      </p>

                      {eventData.registrationDeadline && (
                        <p className="text-xs text-muted-foreground flex items-center gap-2">
                          <BellRing className="h-3.5 w-3.5" />
                          Registration closes on {formatDate(eventData.registrationDeadline.toString())}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 min-w-[220px]">
                      {registrationStatus?.isRegistered || registrationStatus?.hasPendingRequest ? (
                        <>
                          <Button
                            onClick={handleCancelEventRegistration}
                            disabled={cancelingRegistration}
                            variant="outline"
                            className="w-full"
                          >
                            {cancelingRegistration ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <RefreshCcw className="h-4 w-4 mr-2" />
                            )}
                            Cancel Registration
                          </Button>
                          {registrationStatus?.isRegistered && (
                            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 flex items-center gap-2">
                              <BadgeCheck className="h-4 w-4" />
                              Approved to attend this event.
                            </div>
                          )}
                          {registrationStatus?.hasPendingRequest && (
                            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Waiting for approval.
                            </div>
                          )}
                        </>
                      ) : (
                        <Button
                          onClick={handleRegisterEvent}
                          disabled={registeringEvent || !canRegisterForEvent}
                          className="w-full"
                        >
                          {registeringEvent ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : null}
                          {eventData.registrationOpen ? 'Register for Event' : 'Registration Closed'}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border bg-card p-5">
                  <p className="text-sm text-muted-foreground">Total Activities</p>
                  <p className="text-3xl font-bold mt-2 text-foreground">{activitySummary.total}</p>
                </div>
                <div className="rounded-xl border bg-card p-5">
                  <p className="text-sm text-muted-foreground">Users Joined Activities</p>
                  <p className="text-3xl font-bold mt-2 text-foreground">{activitySummary.totalJoinedUsers}</p>
                </div>
                <div className="rounded-xl border bg-card p-5">
                  <p className="text-sm text-muted-foreground">Open Activity Slots</p>
                  <p className="text-3xl font-bold mt-2 text-foreground">{activitySummary.openSlots}</p>
                </div>
              </div>

              <div className="rounded-2xl border bg-card p-6">
                <h2 className="text-xl font-semibold text-foreground mb-4">Event Activities</h2>

                {activities.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No activities have been added for this event yet.</p>
                ) : (
                  <div className="space-y-3">
                    {activities.map((activity) => {
                      const isJoined = joinedMap[activity.id] === true;
                      const isFull = activity.maxParticipants > 0 && activity.currentParticipants >= activity.maxParticipants;

                      return (
                        <div key={activity.id} className="rounded-xl border p-4">
                          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-foreground">{activity.name}</p>
                                <Badge variant="outline">{activity.category}</Badge>
                                <Badge variant="secondary">{activity.activityType}</Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">{activity.description}</p>
                              <p className="text-xs text-muted-foreground flex items-center gap-2">
                                <Clock className="h-3.5 w-3.5" />
                                {formatTime(activity.startTime)} - {formatTime(activity.endTime)}
                              </p>
                            </div>

                            <div className="flex flex-col items-start md:items-end gap-2">
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <UserCheck className="h-4 w-4" />
                                {activity.currentParticipants}/{activity.maxParticipants > 0 ? activity.maxParticipants : '∞'} joined
                              </p>
                              <Button
                                size="sm"
                                onClick={() => handleJoinActivity(activity.id)}
                                disabled={joiningActivityId === activity.id || isJoined || isFull}
                              >
                                {joiningActivityId === activity.id
                                  ? 'Sending...'
                                  : isJoined
                                  ? 'Joined'
                                  : isFull
                                  ? 'Activity Full'
                                  : 'Request Join Activity'}
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default EventDetails;
