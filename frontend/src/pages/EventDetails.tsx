import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  BellRing,
  Calendar,
  Clock,
  HandHeart,
  Loader2,
  MapPin,
  RefreshCcw,
  Sparkles,
  Ticket,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionHeading, SectionLabel } from "@/components/landing/SectionComponents";
import EventRelatedPages from "@/components/events/EventRelatedPages";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { eventManagementService } from "@/services/eventManagementService";
import { useAuth } from "@/context/AuthContext";
import type {
  ActivityParticipationStatusResponse,
  EventActivity,
  EventVolunteerServiceDetail,
  PublicEvent,
} from "@/types/eventManagement";

const EventDetails = () => {
  const { id } = useParams<{ id: string }>();
  const eventId = Number(id);
  const { isAuthenticated } = useAuth();

  const [eventData, setEventData] = useState<PublicEvent | null>(null);
  const [activities, setActivities] = useState<EventActivity[]>([]);
  const [activityStatusMap, setActivityStatusMap] = useState<Record<number, ActivityParticipationStatusResponse>>({});
  const [registrationStatus, setRegistrationStatus] = useState<null | {
    isRegistered: boolean;
    hasPendingRequest: boolean;
    status?: string;
  }>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [joiningActivityId, setJoiningActivityId] = useState<number | null>(null);
  const [registeringEvent, setRegisteringEvent] = useState(false);
  const [cancelingRegistration, setCancelingRegistration] = useState(false);
  const [volunteerModalOpen, setVolunteerModalOpen] = useState(false);
  const [volunteerRoles, setVolunteerRoles] = useState<EventVolunteerServiceDetail[]>([]);
  const [selectedOpportunityId, setSelectedOpportunityId] = useState("");
  const [volunteerNotes, setVolunteerNotes] = useState("");
  const [volunteerLoading, setVolunteerLoading] = useState(false);
  const [submittingVolunteer, setSubmittingVolunteer] = useState(false);
  const [volunteerError, setVolunteerError] = useState("");
  const [volunteerSuccess, setVolunteerSuccess] = useState("");

  const activitySummary = useMemo(() => {
    const total = activities.length;
    const totalJoinedUsers = activities.reduce((sum, activity) => sum + (activity.currentParticipants || 0), 0);
    const openSlots = activities.reduce((sum, activity) => {
      if (!activity.maxParticipants || activity.maxParticipants <= 0) return sum;
      return sum + Math.max(0, activity.maxParticipants - activity.currentParticipants);
    }, 0);

    return { total, totalJoinedUsers, openSlots };
  }, [activities]);

  const load = async () => {
    if (!eventId || Number.isNaN(eventId)) {
      setError("Invalid event id.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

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
              const status = await eventManagementService.checkActivityParticipation(activity.id);
              return [activity.id, status] as const;
            } catch {
              return [activity.id, { isParticipant: false, hasPendingRequest: false }] as const;
            }
          }),
        );

        setActivityStatusMap(Object.fromEntries(statuses));
      } else {
        setActivityStatusMap({});
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load event details.");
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
      setActivityStatusMap((prev) => ({
        ...prev,
        [activityId]: {
          isParticipant: false,
          hasPendingRequest: true,
          status: "Pending",
        },
      }));
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to send activity join request.");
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
        isRegistered: response.status === "Registered",
        hasPendingRequest: response.status === "Pending",
        status: response.status,
      });
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to register for this event.");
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
      alert(err?.response?.data?.message || "Failed to cancel event registration.");
    } finally {
      setCancelingRegistration(false);
    }
  };

  const openVolunteerRequestModal = async () => {
    if (!isAuthenticated) {
      window.location.href = `/login?redirect=/events/${eventId}`;
      return;
    }

    setVolunteerModalOpen(true);
    setVolunteerLoading(true);
    setVolunteerRoles([]);
    setSelectedOpportunityId("");
    setVolunteerNotes("");
    setVolunteerError("");
    setVolunteerSuccess("");

    try {
      const services = await eventManagementService.getEventVolunteerServices(eventId);
      const openServices = services.filter(
        (service) => service.status === "Open" && service.volunteersConfirmed < service.volunteersNeeded,
      );
      setVolunteerRoles(openServices);
      if (openServices.length > 0) {
        setSelectedOpportunityId(String(openServices[0].id));
      }
    } catch (err: any) {
      setVolunteerError(err?.response?.data?.message || "Failed to load volunteer services.");
    } finally {
      setVolunteerLoading(false);
    }
  };

  const handleVolunteerRequestSubmit = async () => {
    if (!selectedOpportunityId) {
      setVolunteerError("Select a volunteer role first.");
      return;
    }

    setSubmittingVolunteer(true);
    setVolunteerError("");
    setVolunteerSuccess("");

    try {
      await eventManagementService.applyForEventVolunteerService(Number(selectedOpportunityId), {
        notes: volunteerNotes.trim() || undefined,
      });
      setVolunteerSuccess("Volunteer request submitted. Wait for approval from Event Management leadership.");
      setVolunteerNotes("");
    } catch (err: any) {
      setVolunteerError(err?.response?.data?.message || "Failed to submit volunteer request.");
    } finally {
      setSubmittingVolunteer(false);
    }
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  const formatShortDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const formatTime = (dateStr: string) =>
    new Date(dateStr).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const canRegisterForEvent = Boolean(
    eventData &&
      eventData.registrationRequired &&
      eventData.registrationOpen &&
      eventData.availableSeats !== 0 &&
      !registrationStatus?.isRegistered &&
      !registrationStatus?.hasPendingRequest,
  );

  const registrationLabel = registrationStatus?.isRegistered
    ? "Approved"
    : registrationStatus?.hasPendingRequest
      ? "Pending Approval"
      : eventData?.registrationOpen
        ? "Registration Open"
        : "Registration Closed";

  const heroImage = eventData?.imageUrl || eventData?.thumbnailUrl || "/images/events-hero.jpg";
  const heroSubtitle = eventData?.description || "See the schedule, register, and join activities around this campus event.";
  const seatsLabel =
    eventData?.availableSeats === -1
      ? "Unlimited seats"
      : eventData?.availableSeats && eventData.availableSeats > 0
        ? `${eventData.availableSeats} seats available`
        : "No seats remaining";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage={heroImage}
        overlayClass="bg-gradient-to-br from-slate-950/85 via-slate-900/75 to-amber-950/70"
        title={eventData?.name || "Event Details"}
        subtitle={heroSubtitle}
        breadcrumb={{ label: "Home", current: eventData?.name || "Event Details" }}
        minHeight="min-h-[65vh]"
        badge={
          eventData ? (
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-4 py-2 text-sm font-semibold text-white backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                {registrationLabel}
              </span>
              {eventData.isFeatured && (
                <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-4 py-2 text-sm font-semibold text-white backdrop-blur">
                  <Sparkles className="h-4 w-4" />
                  Featured Event
                </span>
              )}
            </div>
          ) : undefined
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="heroGhost" className="rounded-full px-5">
              <Link to="/events">
                <ArrowLeft className="h-4 w-4" />
                Back to Events
              </Link>
            </Button>
            <Button
              variant="heroGhost"
              className="rounded-full px-5"
              onClick={openVolunteerRequestModal}
            >
              <HandHeart className="h-4 w-4" />
              Volunteer
            </Button>
            <Button asChild variant="hero" className="rounded-full px-5">
              <a href="#activities">View Activities</a>
            </Button>
          </div>

          {eventData && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-primary-foreground backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-primary-foreground/65">Date</p>
                <p className="mt-2 font-semibold">{formatShortDate(eventData.eventDate)}</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-primary-foreground backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-primary-foreground/65">Venue</p>
                <p className="mt-2 font-semibold">{eventData.venue}</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-primary-foreground backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-primary-foreground/65">Activities</p>
                <p className="mt-2 font-semibold">{activitySummary.total} planned</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-primary-foreground backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-primary-foreground/65">Attendance</p>
                <p className="mt-2 font-semibold">
                  {eventData.currentAttendees}
                  {eventData.maxAttendees > 0 ? ` / ${eventData.maxAttendees}` : ""} joined
                </p>
              </div>
            </div>
          )}
        </div>
      </HeroSection>

      <section className="bg-background py-16">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="flex min-h-[240px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="mx-auto max-w-3xl rounded-3xl border border-red-200 bg-red-50 px-5 py-4 text-red-700 shadow-sm">
              {error}
            </div>
          ) : eventData ? (
            <div className="space-y-10">
              <div className="grid gap-8 xl:grid-cols-[1.75fr_1fr]">
                <div className="space-y-8">
                  <div className="rounded-[28px] border border-border bg-card p-6 shadow-sm md:p-8">
                    <SectionLabel label="Overview" />
                    <SectionHeading>{eventData.name}</SectionHeading>
                    <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground md:text-base">
                      {eventData.description}
                    </p>

                    <div className="mt-8 grid gap-4 md:grid-cols-2">
                      <div className="rounded-2xl border border-border bg-slate-50 p-5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                            <Calendar className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">Event Schedule</p>
                            <p className="mt-1 text-sm text-muted-foreground">{formatDate(eventData.eventDate)}</p>
                            {eventData.endDate && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                Ends {formatDate(eventData.endDate)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-border bg-slate-50 p-5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                            <MapPin className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">Venue</p>
                            <p className="mt-1 text-sm text-muted-foreground">{eventData.venue}</p>
                            <p className="mt-1 text-xs text-muted-foreground">Category: {eventData.category}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-[24px] border border-border bg-card p-5 shadow-sm">
                      <p className="text-sm text-muted-foreground">Activities</p>
                      <p className="mt-2 text-3xl font-bold text-foreground">{activitySummary.total}</p>
                    </div>
                    <div className="rounded-[24px] border border-border bg-card p-5 shadow-sm">
                      <p className="text-sm text-muted-foreground">Joined Activity Slots</p>
                      <p className="mt-2 text-3xl font-bold text-foreground">{activitySummary.totalJoinedUsers}</p>
                    </div>
                    <div className="rounded-[24px] border border-border bg-card p-5 shadow-sm">
                      <p className="text-sm text-muted-foreground">Open Activity Slots</p>
                      <p className="mt-2 text-3xl font-bold text-foreground">{activitySummary.openSlots}</p>
                    </div>
                    <div className="rounded-[24px] border border-border bg-card p-5 shadow-sm">
                      <p className="text-sm text-muted-foreground">Event Attendance</p>
                      <p className="mt-2 text-3xl font-bold text-foreground">{eventData.currentAttendees}</p>
                    </div>
                  </div>

                  <div id="activities" className="rounded-[28px] border border-border bg-card p-6 shadow-sm md:p-8">
                    <SectionLabel label="Activities" />
                    <SectionHeading>Things Happening Inside This Event</SectionHeading>
                    <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground md:text-base">
                      Join the sessions, performances, or contests attached to this event. Activity approvals are handled separately from the main event registration.
                    </p>

                    {activities.length === 0 ? (
                      <div className="mt-8 rounded-3xl border border-dashed border-border bg-slate-50 px-6 py-12 text-center">
                        <Users className="mx-auto h-10 w-10 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">No activities published yet</h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                          Check back later for the full event schedule and participation options.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-8 space-y-4">
                        {activities.map((activity) => {
                          const participation = activityStatusMap[activity.id];
                          const isJoined = participation?.isParticipant === true;
                          const isPending = participation?.hasPendingRequest === true || participation?.status === "Pending";
                          const isFull =
                            activity.maxParticipants > 0 &&
                            activity.currentParticipants >= activity.maxParticipants;

                          return (
                            <div
                              key={activity.id}
                              className="rounded-3xl border border-border bg-gradient-to-br from-white to-slate-50 p-5 shadow-sm transition-shadow hover:shadow-md md:p-6"
                            >
                              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                <div className="min-w-0 space-y-3">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge>{activity.category}</Badge>
                                    <Badge variant="outline">{activity.activityType}</Badge>
                                    <Badge variant="secondary">{activity.status}</Badge>
                                  </div>

                                  <div>
                                    <h3 className="text-xl font-semibold text-foreground">{activity.name}</h3>
                                    <p className="mt-2 text-sm leading-7 text-muted-foreground">
                                      {activity.description}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                                    <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm">
                                      <Clock className="h-4 w-4 text-amber-600" />
                                      {formatTime(activity.startTime)} - {formatTime(activity.endTime)}
                                    </div>
                                    <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm">
                                      <UserCheck className="h-4 w-4 text-sky-600" />
                                      {activity.currentParticipants}/
                                      {activity.maxParticipants > 0 ? activity.maxParticipants : "Unlimited"} joined
                                    </div>
                                  </div>
                                </div>

                                <div className="flex min-w-[220px] flex-col gap-3">
                                  <Button
                                    onClick={() => handleJoinActivity(activity.id)}
                                    disabled={joiningActivityId === activity.id || isJoined || isPending || isFull}
                                    className="w-full rounded-xl"
                                  >
                                    {joiningActivityId === activity.id ? (
                                      <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Sending Request
                                      </>
                                    ) : isJoined ? (
                                      "Joined"
                                    ) : isPending ? (
                                      "Pending Review"
                                    ) : isFull ? (
                                      "Activity Full"
                                    ) : (
                                      "Request Join Activity"
                                    )}
                                  </Button>
                                  <p className="rounded-2xl border border-border bg-white px-4 py-3 text-xs leading-6 text-muted-foreground">
                                    Participation is reviewed by the event team. Join requests stay pending until Event Management approves them and sends any meeting details.
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="rounded-[28px] border border-border bg-card p-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                        <HandHeart className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">Volunteer</p>
                        <p className="text-sm text-muted-foreground">Support the event team behind the scenes</p>
                      </div>
                    </div>

                    <p className="mt-4 text-sm leading-7 text-muted-foreground">
                      Help with setup, registration desks, coordination, media coverage, or other event support roles when volunteer services are open.
                    </p>

                    <div className="mt-5 space-y-3">
                      <Button onClick={openVolunteerRequestModal} variant="outline" className="w-full rounded-xl">
                        <HandHeart className="h-4 w-4" />
                        {isAuthenticated ? "Request to Volunteer" : "Log In to Volunteer"}
                      </Button>
                      <p className="rounded-2xl border border-border bg-white px-4 py-3 text-xs leading-6 text-muted-foreground">
                        Volunteer requests are reviewed separately by Event Management leadership.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-[28px] border border-border bg-card p-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                        <Ticket className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">Registration</p>
                        <p className="text-sm text-muted-foreground">{registrationLabel}</p>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <Badge variant={registrationStatus?.isRegistered ? "default" : "outline"}>
                        {registrationLabel}
                      </Badge>
                      <Badge variant="secondary">{seatsLabel}</Badge>
                    </div>

                    <p className="mt-4 text-sm leading-7 text-muted-foreground">
                      {eventData.registrationRequired
                        ? registrationStatus?.isRegistered
                          ? "Your registration is approved and you are ready to attend."
                          : registrationStatus?.hasPendingRequest
                            ? "Your event registration is waiting for approval from Event Management."
                            : "Submit a registration request to reserve your place at this event."
                        : "This event does not need a separate registration. You can follow the details and join available activities directly."}
                    </p>

                    {eventData.registrationDeadline && (
                      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        <div className="flex items-center gap-2 font-medium">
                          <BellRing className="h-4 w-4" />
                          Registration Deadline
                        </div>
                        <p className="mt-1 text-xs text-amber-700">
                          {formatDate(eventData.registrationDeadline.toString())}
                        </p>
                      </div>
                    )}

                    <div className="mt-5 space-y-3">
                      {registrationStatus?.isRegistered || registrationStatus?.hasPendingRequest ? (
                        <>
                          <Button
                            onClick={handleCancelEventRegistration}
                            disabled={cancelingRegistration}
                            variant="outline"
                            className="w-full rounded-xl"
                          >
                            {cancelingRegistration ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Canceling
                              </>
                            ) : (
                              <>
                                <RefreshCcw className="h-4 w-4" />
                                Cancel Registration
                              </>
                            )}
                          </Button>

                          {registrationStatus.isRegistered && (
                            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                              <BadgeCheck className="h-4 w-4" />
                              Approved to attend this event.
                            </div>
                          )}

                          {registrationStatus.hasPendingRequest && (
                            <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Waiting for approval.
                            </div>
                          )}
                        </>
                      ) : eventData.registrationRequired ? (
                        <Button
                          onClick={handleRegisterEvent}
                          disabled={registeringEvent || !canRegisterForEvent}
                          className="w-full rounded-xl"
                        >
                          {registeringEvent ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                          {eventData.registrationOpen ? "Register for Event" : "Registration Closed"}
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <div className="rounded-[28px] border border-border bg-card p-6 shadow-sm">
                    <p className="text-sm font-semibold text-foreground">Quick Facts</p>
                    <div className="mt-5 space-y-4">
                      <div className="flex items-start gap-3">
                        <Calendar className="mt-0.5 h-4 w-4 text-amber-600" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Date</p>
                          <p className="text-sm text-muted-foreground">{formatDate(eventData.eventDate)}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <MapPin className="mt-0.5 h-4 w-4 text-sky-600" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Venue</p>
                          <p className="text-sm text-muted-foreground">{eventData.venue}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Users className="mt-0.5 h-4 w-4 text-emerald-600" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Attendance</p>
                          <p className="text-sm text-muted-foreground">
                            {eventData.currentAttendees}
                            {eventData.maxAttendees > 0 ? ` of ${eventData.maxAttendees}` : ""} attending
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Clock className="mt-0.5 h-4 w-4 text-violet-600" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Category</p>
                          <p className="text-sm text-muted-foreground">{eventData.category}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-[28px] border border-border bg-card shadow-sm">
                    <div
                      className="h-56 bg-cover bg-center"
                      style={{ backgroundImage: `url('${heroImage}')` }}
                    />
                    <div className="p-6">
                      <p className="text-lg font-semibold text-foreground">Need more event options?</p>
                      <p className="mt-2 text-sm leading-7 text-muted-foreground">
                        Browse the full events page to compare schedules, explore featured programs, and find other activities happening on campus.
                      </p>
                      <Button asChild variant="outline" className="mt-4 w-full rounded-xl">
                        <Link to="/events">Open Events Hub</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {!loading && !error && eventData && (
        <EventRelatedPages
          heading="Related Public Pages"
          description="A few nearby campus pages that match the event experience and help students keep exploring."
        />
      )}

      {volunteerModalOpen && eventData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setVolunteerModalOpen(false)} />

          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">Volunteer Request</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">{eventData.name}</p>
              </div>
              <button
                onClick={() => setVolunteerModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {volunteerLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-7 w-7 animate-spin text-violet-600" />
                </div>
              ) : (
                <>
                  {volunteerRoles.length === 0 ? (
                    <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                      No open volunteer roles for this event right now.
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="text-sm font-medium text-foreground">Choose Volunteer Role</label>
                        <select
                          value={selectedOpportunityId}
                          onChange={(e) => setSelectedOpportunityId(e.target.value)}
                          className="mt-1.5 h-10 w-full rounded-lg border border-border bg-background px-3 text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          {volunteerRoles.map((role) => (
                            <option key={role.id} value={String(role.id)}>
                              {role.title} - {role.serviceType} ({Math.max(0, role.volunteersNeeded - role.volunteersConfirmed)} slots)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="rounded-md border border-violet-200 bg-violet-50 p-2.5 text-xs text-muted-foreground">
                        Your request will be reviewed by Event Management leadership.
                      </div>

                      <div>
                        <label className="text-sm font-medium text-foreground">Notes (optional)</label>
                        <textarea
                          value={volunteerNotes}
                          onChange={(e) => setVolunteerNotes(e.target.value)}
                          rows={3}
                          maxLength={500}
                          placeholder="Tell the team your experience or availability"
                          className="mt-1.5 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                        />
                      </div>
                    </>
                  )}

                  {volunteerError && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                      {volunteerError}
                    </div>
                  )}

                  {volunteerSuccess && (
                    <div className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                      {volunteerSuccess}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button variant="outline" onClick={() => setVolunteerModalOpen(false)}>
                      Close
                    </Button>
                    <Button
                      onClick={handleVolunteerRequestSubmit}
                      disabled={submittingVolunteer || volunteerRoles.length === 0 || !selectedOpportunityId}
                      className="bg-green-600 text-white hover:bg-green-700"
                    >
                      {submittingVolunteer ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <HandHeart className="mr-1.5 h-4 w-4" /> Submit Request
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default EventDetails;
