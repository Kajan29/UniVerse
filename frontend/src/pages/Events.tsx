import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  HandHeart,
  Loader2,
  MapPin,
  Users,
  X,
} from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionHeading, SectionLabel } from "@/components/landing/SectionComponents";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { eventManagementService } from "@/services/eventManagementService";
import type { EventVolunteerServiceDetail, PublicEvent } from "@/types/eventManagement";
import { useAuth } from "@/context/AuthContext";
import JoinEventTeam from "@/components/events/JoinEventTeam";
import EventRelatedPages from "@/components/events/EventRelatedPages";

const EventCardSkeleton = () => (
  <div className="overflow-hidden rounded-[28px] border border-border bg-card shadow-sm">
    <Skeleton className="h-52 w-full rounded-none" />
    <div className="p-6">
      <Skeleton className="h-6 w-32 rounded-full" />
      <Skeleton className="mt-4 h-7 w-full" />
      <Skeleton className="mt-2 h-7 w-2/3" />
      <Skeleton className="mt-4 h-4 w-3/4" />
      <div className="mt-5 flex justify-between">
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-xl" />
      </div>
    </div>
  </div>
);

const FilterSkeleton = () => (
  <div className="mb-10 rounded-[28px] border border-border bg-card p-5 shadow-sm">
    <Skeleton className="h-5 w-24 rounded-full" />
    <Skeleton className="mt-4 h-10 w-72" />
    <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
    <div className="mt-6 flex flex-wrap gap-2">
      {[1, 2, 3, 4, 5].map((item) => (
        <Skeleton key={item} className="h-10 w-24 rounded-full" />
      ))}
    </div>
  </div>
);

const FeaturedEventSkeleton = () => (
  <section className="bg-surface py-16">
    <div className="container mx-auto px-4">
      <div className="overflow-hidden rounded-[32px] border border-border bg-card shadow-xl">
        <div className="grid lg:grid-cols-2">
          <div className="p-8 lg:p-12">
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="mt-4 h-4 w-28 rounded-full" />
            <Skeleton className="mt-4 h-10 w-3/4" />
            <Skeleton className="mt-3 h-5 w-full" />
            <Skeleton className="mt-2 h-5 w-5/6" />
            <div className="mt-6 flex gap-4">
              {[1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-20 w-20 rounded-2xl" />
              ))}
            </div>
          </div>
          <Skeleton className="h-72 rounded-none lg:h-auto" />
        </div>
      </div>
    </div>
  </section>
);

const PastEventsSkeleton = () => (
  <section className="bg-surface py-16">
    <div className="container mx-auto px-4">
      <Skeleton className="mb-4 h-5 w-20 rounded-full" />
      <Skeleton className="mb-8 h-10 w-48" />
      <div className="space-y-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="flex items-center justify-between rounded-[24px] border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-4">
              <Skeleton className="h-14 w-14 rounded-2xl" />
              <div>
                <Skeleton className="h-5 w-52" />
                <Skeleton className="mt-2 h-4 w-64" />
              </div>
            </div>
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  </section>
);

const Events = () => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [featuredEvents, setFeaturedEvents] = useState<PublicEvent[]>([]);
  const [pastEvents, setPastEvents] = useState<PublicEvent[]>([]);
  const [categories, setCategories] = useState<string[]>(["All"]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registering, setRegistering] = useState<number | null>(null);
  const [volunteerModalOpen, setVolunteerModalOpen] = useState(false);
  const [volunteerEvent, setVolunteerEvent] = useState<PublicEvent | null>(null);
  const [volunteerRoles, setVolunteerRoles] = useState<EventVolunteerServiceDetail[]>([]);
  const [selectedOpportunityId, setSelectedOpportunityId] = useState("");
  const [volunteerNotes, setVolunteerNotes] = useState("");
  const [volunteerLoading, setVolunteerLoading] = useState(false);
  const [submittingVolunteer, setSubmittingVolunteer] = useState(false);
  const [volunteerError, setVolunteerError] = useState("");
  const [volunteerSuccess, setVolunteerSuccess] = useState("");
  const isInitialLoadCompleted = useRef(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!isInitialLoadCompleted.current) return;

    const debounceTimer = window.setTimeout(() => {
      loadEvents();
    }, 300);

    return () => {
      window.clearTimeout(debounceTimer);
    };
  }, [activeFilter, search]);

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [eventsData, categoriesData] = await Promise.all([
        eventManagementService.getPublicEvents(),
        eventManagementService.getCategories(),
      ]);

      setEvents(eventsData);
      setCategories(["All", ...categoriesData]);
      isInitialLoadCompleted.current = true;

      void Promise.allSettled([
        eventManagementService.getFeaturedEvents(),
        eventManagementService.getPastEvents(5),
      ]).then(([featuredResult, pastResult]) => {
        if (featuredResult.status === "fulfilled") {
          setFeaturedEvents(featuredResult.value);
        }
        if (pastResult.status === "fulfilled") {
          setPastEvents(pastResult.value);
        }
      });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load events.");
      isInitialLoadCompleted.current = false;
    } finally {
      setLoading(false);
    }
  };

  const loadEvents = async () => {
    try {
      const category = activeFilter === "All" ? undefined : activeFilter;
      const searchQuery = search.trim() || undefined;
      const data = await eventManagementService.getPublicEvents(category, searchQuery);
      setEvents(data);
    } catch (err) {
      console.error("Failed to filter events:", err);
    }
  };

  const handleRegister = async (eventId: number) => {
    if (!isAuthenticated) {
      window.location.href = "/login?redirect=/events";
      return;
    }

    setRegistering(eventId);
    try {
      await eventManagementService.registerForEvent(eventId);
      await loadEvents();
      alert("Event registration submitted. Wait for Event Management approval.");
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to register for the event.");
    } finally {
      setRegistering(null);
    }
  };

  const openVolunteerRequestModal = async (event: PublicEvent) => {
    if (!isAuthenticated) {
      window.location.href = "/login?redirect=/events";
      return;
    }

    setVolunteerEvent(event);
    setVolunteerModalOpen(true);
    setVolunteerLoading(true);
    setVolunteerRoles([]);
    setSelectedOpportunityId("");
    setVolunteerNotes("");
    setVolunteerError("");
    setVolunteerSuccess("");

    try {
      const services = await eventManagementService.getEventVolunteerServices(event.id);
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

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase();
  };

  const formatFullDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  };

  const getCountdown = (dateStr: string) => {
    const diff = new Date(dateStr).getTime() - Date.now();
    if (diff <= 0) return null;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return {
      days: String(days).padStart(2, "0"),
      hours: String(hours).padStart(2, "0"),
      mins: String(mins).padStart(2, "0"),
    };
  };

  const resolveEventImage = (event: PublicEvent) =>
    event.thumbnailUrl || event.imageUrl || "/images/events-hero.jpg";

  const featuredEvent = featuredEvents[0];
  const countdown = featuredEvent ? getCountdown(featuredEvent.eventDate) : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/events-hero.jpg"
        overlayClass="bg-gradient-to-br from-slate-950/85 via-slate-900/75 to-amber-950/75"
        title="University Events"
        subtitle="Register, participate, volunteer, and stay connected with everything happening on campus."
        breadcrumb={{ label: "Home", current: "Events" }}
        minHeight="min-h-[62vh]"
      >
        <div className="flex max-w-md">
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 rounded-l-full border border-primary-foreground/20 bg-primary-foreground/10 px-5 py-3 text-sm text-primary-foreground placeholder:text-primary-foreground/40"
          />
          <Button className="rounded-l-none rounded-r-full px-6">Search</Button>
        </div>
      </HeroSection>

      {loading && (
        <>
          <section className="bg-background py-16">
            <div className="container mx-auto px-4">
              <FilterSkeleton />
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <EventCardSkeleton key={item} />
                ))}
              </div>
            </div>
          </section>
          <FeaturedEventSkeleton />
          <PastEventsSkeleton />
        </>
      )}

      {error && !loading && (
        <div className="container mx-auto px-4 py-12">
          <div className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadData} className="ml-auto">
              Retry
            </Button>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          <section className="bg-background py-16">
            <div className="container mx-auto px-4">
              <div className="mb-10 rounded-[28px] border border-border bg-gradient-to-br from-amber-50 via-white to-slate-50 p-5 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <SectionLabel label="Discover" />
                    <SectionHeading className="text-2xl md:text-3xl">Upcoming Event Lineup</SectionHeading>
                    <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                      Filter the latest campus programs, open the full event detail page, or send a volunteer request if you want to help.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-100 bg-white px-5 py-4 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Results</p>
                    <p className="mt-2 text-3xl font-bold text-foreground">{events.length}</p>
                    <p className="text-sm text-muted-foreground">events in view</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => setActiveFilter(category)}
                      className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
                        activeFilter === category
                          ? "bg-primary text-primary-foreground shadow-md"
                          : "bg-white text-foreground shadow-sm hover:bg-primary/10"
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              {events.length === 0 ? (
                <div className="rounded-[28px] bg-surface py-16 text-center">
                  <Calendar className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                  <h3 className="mb-2 text-lg font-semibold text-foreground">No Events Found</h3>
                  <p className="text-sm text-muted-foreground">
                    {search ? "Try a different search term." : "Check back later for upcoming events."}
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      className="group overflow-hidden rounded-[28px] border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                    >
                      <div
                        className="relative h-52 bg-cover bg-center bg-muted"
                        style={{ backgroundImage: `url('${resolveEventImage(event)}')` }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent" />
                        <div className="absolute left-4 top-4 rounded-2xl bg-white/95 px-3 py-2 text-xs font-bold text-slate-900 shadow-sm">
                          {formatDate(event.eventDate)}
                        </div>
                        {event.isFeatured && (
                          <div className="absolute right-4 top-4 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm">
                            Featured
                          </div>
                        )}
                        <div className="absolute bottom-4 left-4 right-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-900">
                              {event.category}
                            </span>
                            <span className="rounded-full bg-slate-900/75 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                              {event.registrationRequired ? "Registration Event" : "Open Access"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-6">
                        <h4 className="line-clamp-2 font-sans text-xl font-semibold text-foreground">{event.name}</h4>
                        <p className="mt-3 line-clamp-2 text-sm leading-7 text-muted-foreground">
                          {event.description || "Join this university event and explore activities, registrations, and volunteer roles."}
                        </p>

                        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span className="truncate">{event.venue}</span>
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-3">
                          {event.registrationRequired ? (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                                event.registrationOpen && event.availableSeats !== 0
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              <Users className="h-3 w-3" />
                              {!event.registrationOpen
                                ? "Registration closed"
                                : event.availableSeats === -1
                                  ? "Registration open"
                                  : event.availableSeats > 0
                                    ? `${event.availableSeats} seats left`
                                    : "Registration closed"}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-muted-foreground">Free entry</span>
                          )}

                          <Button size="sm" variant="outline" asChild>
                            <Link to={`/events/${event.id}`}>View Details</Link>
                          </Button>
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {event.registrationRequired ? (
                            <Button
                              size="sm"
                              onClick={() => handleRegister(event.id)}
                              disabled={registering === event.id || !event.registrationOpen || event.availableSeats === 0}
                              className="w-full rounded-xl"
                            >
                              {registering === event.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  Register Event <ArrowRight className="ml-1 h-3 w-3" />
                                </>
                              )}
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" className="w-full rounded-xl" asChild>
                              <Link to={`/events/${event.id}`}>View Details</Link>
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full rounded-xl border-green-200 text-green-700 hover:bg-green-50"
                            onClick={() => openVolunteerRequestModal(event)}
                          >
                            <HandHeart className="mr-1.5 h-3.5 w-3.5" />
                            Volunteer Request
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {featuredEvent && (
            <section className="bg-surface py-16">
              <div className="container mx-auto px-4">
                <div className="overflow-hidden rounded-[32px] border border-border bg-card shadow-xl">
                  <div className="grid lg:grid-cols-2">
                    <div className="flex flex-col justify-center bg-gradient-to-br from-white via-amber-50/60 to-slate-50 p-8 lg:p-12">
                      <span className="mb-4 w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                        {featuredEvent.registrationRequired
                          ? featuredEvent.registrationOpen
                            ? "Registrations Open"
                            : "Registration Closed"
                          : "Free Entry"}
                      </span>
                      <SectionLabel label="Featured Event" />
                      <h3 className="mb-3 text-2xl font-bold font-display text-foreground md:text-4xl">
                        {featuredEvent.name}
                      </h3>
                      <p className="mb-5 text-sm leading-7 text-muted-foreground md:text-base">
                        {featuredEvent.description || "Join us for this exciting university event!"}
                      </p>

                      <div className="mb-6 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1 rounded-full bg-white px-4 py-2 shadow-sm">
                          <Calendar className="h-4 w-4" />
                          {formatFullDate(featuredEvent.eventDate)}
                        </span>
                        <span className="flex items-center gap-1 rounded-full bg-white px-4 py-2 shadow-sm">
                          <MapPin className="h-4 w-4" />
                          {featuredEvent.venue}
                        </span>
                      </div>

                      {countdown && (
                        <div className="mb-6 flex gap-4">
                          {[
                            { label: "Days", value: countdown.days },
                            { label: "Hours", value: countdown.hours },
                            { label: "Mins", value: countdown.mins },
                          ].map((item) => (
                            <div key={item.label} className="min-w-[84px] rounded-2xl border border-border bg-white px-4 py-3 text-center shadow-sm">
                              <div className="font-display text-3xl font-bold text-primary">{item.value}</div>
                              <div className="text-xs text-muted-foreground">{item.label}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {featuredEvent.registrationRequired ? (
                          <Button
                            size="lg"
                            className="w-fit"
                            onClick={() => handleRegister(featuredEvent.id)}
                            disabled={
                              registering === featuredEvent.id ||
                              !featuredEvent.registrationOpen ||
                              featuredEvent.availableSeats === 0
                            }
                          >
                            {registering === featuredEvent.id ? (
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            ) : null}
                            Register Event <ArrowRight className="ml-2 h-4 w-4" />
                          </Button>
                        ) : (
                          <Button size="lg" asChild>
                            <Link to={`/events/${featuredEvent.id}`}>View Details</Link>
                          </Button>
                        )}

                        <Button
                          size="lg"
                          variant="outline"
                          className="border-green-200 text-green-700 hover:bg-green-50"
                          onClick={() => openVolunteerRequestModal(featuredEvent)}
                        >
                          <HandHeart className="mr-2 h-4 w-4" /> Volunteer Request
                        </Button>
                      </div>
                    </div>

                    <div
                      className="h-72 bg-cover bg-center lg:h-auto"
                      style={{ backgroundImage: `url('${resolveEventImage(featuredEvent)}')` }}
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {pastEvents.length > 0 && (
            <section className="bg-surface py-16">
              <div className="container mx-auto px-4">
                <SectionLabel label="Archive" />
                <SectionHeading>Past Events</SectionHeading>
                <div className="mt-8 space-y-3">
                  {pastEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex flex-col gap-4 rounded-[24px] border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md md:flex-row md:items-center md:justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="h-14 w-14 flex-shrink-0 rounded-2xl bg-cover bg-center bg-muted"
                          style={{ backgroundImage: `url('${resolveEventImage(event)}')` }}
                        >
                          {!event.thumbnailUrl && !event.imageUrl && <Clock className="m-auto h-5 w-5 text-muted-foreground" />}
                        </div>
                        <div>
                          <h4 className="font-sans text-base font-semibold text-foreground">{event.name}</h4>
                          <span className="text-xs text-muted-foreground">{formatFullDate(event.eventDate)} | {event.currentAttendees} attended</span>
                        </div>
                      </div>
                      <Link
                        to={`/events/${event.id}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-primary transition-all hover:gap-2"
                      >
                        View Recap <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {!loading && !error && (
        <EventRelatedPages
          heading="More Pages Connected To Events"
          description="Explore the other public spaces students usually visit alongside the events hub."
        />
      )}

      {volunteerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setVolunteerModalOpen(false)} />

          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">Volunteer Request</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">{volunteerEvent?.name ?? "Select role"}</p>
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

      <JoinEventTeam />

      <Footer />
    </div>
  );
};

export default Events;
