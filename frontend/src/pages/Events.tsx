import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Calendar, MapPin, Users, Loader2, AlertCircle, HandHeart, X } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { eventManagementService } from "@/services/eventManagementService";
import type { EventVolunteerServiceDetail, PublicEvent } from "@/types/eventManagement";
import { useAuth } from "@/context/AuthContext";
import JoinEventTeam from "@/components/events/JoinEventTeam";

// Skeleton components for loading states
const EventCardSkeleton = () => (
  <div className="bg-card rounded-xl overflow-hidden shadow-card">
    <Skeleton className="h-44 w-full rounded-none" />
    <div className="p-5">
      <Skeleton className="h-5 w-20 rounded-full" />
      <Skeleton className="mt-2 h-5 w-full" />
      <Skeleton className="mt-1 h-5 w-3/4" />
      <Skeleton className="mt-2 h-4 w-1/2" />
      <div className="flex items-center justify-between mt-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-20 rounded-md" />
      </div>
    </div>
  </div>
);

const FilterSkeleton = () => (
  <div className="flex flex-wrap gap-2 mb-8">
    {[1, 2, 3, 4, 5].map((i) => (
      <Skeleton key={i} className="h-10 w-24 rounded-full" />
    ))}
  </div>
);

const FeaturedEventSkeleton = () => (
  <section className="py-16 bg-surface">
    <div className="container mx-auto px-4">
      <div className="bg-card rounded-xl overflow-hidden shadow-card border-l-4 border-l-primary">
        <div className="grid lg:grid-cols-2">
          <div className="p-8 lg:p-12">
            <Skeleton className="h-6 w-36 rounded-full" />
            <Skeleton className="mt-4 h-10 w-3/4" />
            <Skeleton className="mt-2 h-10 w-1/2" />
            <Skeleton className="mt-4 h-5 w-full" />
            <Skeleton className="mt-2 h-5 w-4/5" />
            <div className="flex items-center gap-4 mt-4">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-32" />
            </div>
            <div className="flex gap-6 mt-6">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-16" />
              ))}
            </div>
            <Skeleton className="mt-6 h-12 w-40 rounded-lg" />
          </div>
          <Skeleton className="h-64 lg:h-auto rounded-none" />
        </div>
      </div>
    </div>
  </section>
);

const PastEventsSkeleton = () => (
  <section className="py-16 bg-surface">
    <div className="container mx-auto px-4">
      <Skeleton className="h-4 w-16 mb-2" />
      <Skeleton className="h-8 w-32 mb-8" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-card rounded-lg p-4 flex items-center justify-between shadow-card">
            <div className="flex items-center gap-4">
              <Skeleton className="w-12 h-12 rounded-lg" />
              <div>
                <Skeleton className="h-4 w-40" />
                <Skeleton className="mt-1 h-3 w-32" />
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

      // Load non-critical sections after the main events grid is visible.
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
        (service) => service.status === "Open" && service.volunteersConfirmed < service.volunteersNeeded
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
    return { days: String(days).padStart(2, "0"), hours: String(hours).padStart(2, "0"), mins: String(mins).padStart(2, "0") };
  };

  const featuredEvent = featuredEvents[0];
  const countdown = featuredEvent ? getCountdown(featuredEvent.eventDate) : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/events-hero.jpg"
        title="University Events"
        subtitle="Register, participate, and stay updated"
        breadcrumb={{ label: "Home", current: "Events" }}
      >
        <div className="flex max-w-md">
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-primary-foreground/10 border border-primary-foreground/20 rounded-l-full px-5 py-3 text-primary-foreground text-sm placeholder:text-primary-foreground/40"
          />
          <Button className="rounded-r-full rounded-l-none px-6">Search</Button>
        </div>
      </HeroSection>

      {/* Loading State with Skeletons */}
      {loading && (
        <>
          <section className="py-16 bg-background">
            <div className="container mx-auto px-4">
              <FilterSkeleton />
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <EventCardSkeleton key={i} />
                ))}
              </div>
            </div>
          </section>
          <FeaturedEventSkeleton />
          <PastEventsSkeleton />
        </>
      )}

      {error && !loading && (
        <div className="py-12 container mx-auto px-4">
          <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/30 text-destructive rounded-lg px-4 py-3">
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
          {/* Filters + Grid */}
          <section className="py-16 bg-background">
            <div className="container mx-auto px-4">
              <div className="flex flex-wrap gap-2 mb-8">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveFilter(cat)}
                    className={`px-5 py-2 rounded-full text-sm font-semibold transition-all
                      ${activeFilter === cat ? "bg-primary text-primary-foreground" : "bg-surface text-foreground hover:bg-primary/10"}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {events.length === 0 ? (
                <div className="text-center py-16 bg-surface rounded-xl">
                  <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Events Found</h3>
                  <p className="text-muted-foreground text-sm">
                    {search ? "Try a different search term." : "Check back later for upcoming events."}
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {events.map((event) => (
                    <div key={event.id} className="bg-card rounded-xl overflow-hidden shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all">
                      <div
                        className="relative h-44 bg-cover bg-center bg-muted"
                        style={{ backgroundImage: event.imageUrl ? `url('${event.thumbnailUrl || event.imageUrl}')` : `url('/images/event-default.jpg')` }}
                      >
                        <div className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-lg">
                          {formatDate(event.eventDate)}
                        </div>
                        {event.isFeatured && (
                          <div className="absolute top-3 right-3 bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                            Featured
                          </div>
                        )}
                      </div>
                      <div className="p-5">
                        <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                          {event.category}
                        </span>
                        <h4 className="font-semibold text-foreground mt-2 font-sans line-clamp-2">{event.name}</h4>

                        <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          <span className="truncate">{event.venue}</span>
                        </div>

                        <div className="flex items-center justify-between mt-4">
                          {event.registrationRequired ? (
                            <span className={`text-xs font-semibold flex items-center gap-1 ${
                              event.registrationOpen && event.availableSeats !== 0
                                ? "text-success"
                                : "text-destructive"
                            }`}>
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

                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {event.registrationRequired ? (
                            <Button
                              size="sm"
                              onClick={() => handleRegister(event.id)}
                              disabled={registering === event.id || !event.registrationOpen || event.availableSeats === 0}
                              className="w-full"
                            >
                              {registering === event.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>Register Event <ArrowRight className="h-3 w-3 ml-1" /></>
                              )}
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" className="w-full" asChild>
                              <Link to={`/events/${event.id}`}>View Details</Link>
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full border-green-200 text-green-700 hover:bg-green-50"
                            onClick={() => openVolunteerRequestModal(event)}
                          >
                            <HandHeart className="h-3.5 w-3.5 mr-1.5" />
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

          {/* Featured Event */}
          {featuredEvent && (
            <section className="py-16 bg-surface">
              <div className="container mx-auto px-4">
                <div className="bg-card rounded-xl overflow-hidden shadow-card border-l-4 border-l-primary">
                  <div className="grid lg:grid-cols-2">
                    <div className="p-8 lg:p-12 flex flex-col justify-center">
                      <span className="text-xs font-bold text-success bg-success/10 px-3 py-1 rounded-full w-fit mb-4">
                        {featuredEvent.registrationRequired
                          ? featuredEvent.registrationOpen
                            ? "Registrations Open"
                            : "Registration Closed"
                          : "Free Entry"}
                      </span>
                      <h3 className="text-2xl md:text-3xl font-bold font-display text-foreground mb-2">
                        {featuredEvent.name}
                      </h3>
                      <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                        {featuredEvent.description || "Join us for this exciting university event!"}
                      </p>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {formatFullDate(featuredEvent.eventDate)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {featuredEvent.venue}
                        </span>
                      </div>

                      {countdown && (
                        <div className="flex gap-6 mb-6">
                          {[
                            { label: "Days", value: countdown.days },
                            { label: "Hours", value: countdown.hours },
                            { label: "Mins", value: countdown.mins }
                          ].map((t) => (
                            <div key={t.label} className="text-center">
                              <div className="text-3xl font-bold text-primary font-display">{t.value}</div>
                              <div className="text-xs text-muted-foreground">{t.label}</div>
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
                            disabled={registering === featuredEvent.id || !featuredEvent.registrationOpen || featuredEvent.availableSeats === 0}
                          >
                            {registering === featuredEvent.id ? (
                              <Loader2 className="h-5 w-5 animate-spin mr-2" />
                            ) : null}
                            Register Event <ArrowRight className="h-4 w-4 ml-2" />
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
                          <HandHeart className="h-4 w-4 mr-2" /> Volunteer Request
                        </Button>
                      </div>
                    </div>
                    <div
                      className="h-64 lg:h-auto bg-cover bg-center"
                      style={{
                        backgroundImage: featuredEvent.imageUrl
                          ? `url('${featuredEvent.imageUrl}')`
                          : "url('/images/events-hero.jpg')"
                      }}
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Past Events */}
          {pastEvents.length > 0 && (
            <section className="py-16 bg-surface">
              <div className="container mx-auto px-4">
                <SectionLabel label="Archive" />
                <SectionHeading>Past Events</SectionHeading>
                <div className="mt-8 space-y-3">
                  {pastEvents.map((event) => (
                    <div key={event.id} className="bg-card rounded-lg p-4 flex items-center justify-between shadow-card">
                      <div className="flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-lg bg-cover bg-center bg-muted flex-shrink-0"
                          style={{ backgroundImage: event.thumbnailUrl ? `url('${event.thumbnailUrl}')` : undefined }}
                        >
                          {!event.thumbnailUrl && <Clock className="h-5 w-5 text-muted-foreground m-auto" />}
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground text-sm font-sans">{event.name}</h4>
                          <span className="text-xs text-muted-foreground">
                            {formatFullDate(event.eventDate)} · {event.currentAttendees} attended
                          </span>
                        </div>
                      </div>
                      <Link to={`/events/${event.id}`} className="text-primary text-sm font-semibold inline-flex items-center gap-1 hover:gap-2 transition-all">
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

      {volunteerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setVolunteerModalOpen(false)}
          />

          <div className="relative w-full max-w-lg rounded-2xl bg-card border border-border shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-foreground">Volunteer Request</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {volunteerEvent?.name ?? "Select role"}
                </p>
              </div>
              <button
                onClick={() => setVolunteerModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-muted text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {volunteerLoading ? (
                <div className="py-8 flex items-center justify-center">
                  <Loader2 className="h-7 w-7 animate-spin text-violet-600" />
                </div>
              ) : (
                <>
                  {volunteerRoles.length === 0 ? (
                    <div className="text-sm text-muted-foreground bg-muted/40 border border-border rounded-lg p-4">
                      No open volunteer roles for this event right now.
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="text-sm font-medium text-foreground">Choose Volunteer Role</label>
                        <select
                          value={selectedOpportunityId}
                          onChange={(e) => setSelectedOpportunityId(e.target.value)}
                          className="mt-1.5 w-full h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          {volunteerRoles.map((role) => (
                            <option key={role.id} value={String(role.id)}>
                              {role.title} - {role.serviceType} ({Math.max(0, role.volunteersNeeded - role.volunteersConfirmed)} slots)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="text-xs text-muted-foreground bg-violet-50 border border-violet-200 rounded-md p-2.5">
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
                          className="mt-1.5 w-full border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                        />
                      </div>
                    </>
                  )}

                  {volunteerError && (
                    <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                      {volunteerError}
                    </div>
                  )}

                  {volunteerSuccess && (
                    <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">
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
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      {submittingVolunteer ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <HandHeart className="h-4 w-4 mr-1.5" /> Submit Request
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

      {/* Join Event Management Team Section */}
      <JoinEventTeam />

      <Footer />
    </div>
  );
};

export default Events;
