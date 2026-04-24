import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, MapPin, LayoutDashboard, HandHeart, Users } from "lucide-react";
import { format, differenceInDays, differenceInHours, differenceInMinutes } from "date-fns";
import { eventManagementService } from "@/services/eventManagementService";
import type { PublicEvent } from "@/types/eventManagement";
import { Skeleton } from "@/components/ui/skeleton";

const FeaturedEventSkeleton = () => (
  <section className="py-14 bg-surface">
    <div className="container mx-auto px-4">
      <div className="relative overflow-hidden rounded-[28px] border border-primary/20 bg-card shadow-card">
        <div className="grid lg:grid-cols-2">
          <div className="relative p-7 md:p-10 lg:p-12">
            <div className="absolute inset-y-0 left-0 w-1 bg-primary/30" />
            <Skeleton className="h-8 w-40 rounded-full" />
            <Skeleton className="mt-6 h-12 w-3/4" />
            <Skeleton className="mt-2 h-12 w-1/2" />
            <Skeleton className="mt-4 h-5 w-full max-w-xl" />
            <Skeleton className="mt-2 h-5 w-4/5 max-w-xl" />
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-32" />
            </div>
            <div className="mt-6 flex gap-3">
              <Skeleton className="h-8 w-28 rounded-full" />
              <Skeleton className="h-8 w-28 rounded-full" />
            </div>
            <div className="mt-8 grid max-w-sm grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
            <Skeleton className="mt-8 h-12 w-40 rounded-xl" />
          </div>
          <Skeleton className="min-h-[280px] md:min-h-[420px] rounded-none" />
        </div>
      </div>
    </div>
  </section>
);

const FeaturedEventCard = () => {
  const [featuredEvent, setFeaturedEvent] = useState<PublicEvent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFeaturedEvent = async () => {
      try {
        const homePageEvents = await eventManagementService.getHomePageEvents();
        if (homePageEvents.length > 0) {
          setFeaturedEvent(homePageEvents[0]);
        } else {
          const featured = await eventManagementService.getFeaturedEvents();
          if (featured.length > 0) {
            setFeaturedEvent(featured[0]);
          }
        }
      } catch (error) {
        console.error("Failed to load featured event:", error);
      } finally {
        setLoading(false);
      }
    };

    loadFeaturedEvent();
  }, []);

  const countdown = useMemo(() => {
    if (!featuredEvent) return { days: 0, hours: 0, mins: 0 };
    const eventDate = new Date(featuredEvent.eventDate);
    const now = new Date();
    if (eventDate <= now) return { days: 0, hours: 0, mins: 0 };
    return {
      days: differenceInDays(eventDate, now),
      hours: differenceInHours(eventDate, now) % 24,
      mins: differenceInMinutes(eventDate, now) % 60,
    };
  }, [featuredEvent]);

  if (loading) return <FeaturedEventSkeleton />;
  if (!featuredEvent) return null;

  const eventDate = new Date(featuredEvent.eventDate);
  const isPast = eventDate < new Date();
  const hasCountdown = !isPast && (countdown.days > 0 || countdown.hours > 0 || countdown.mins > 0);

  const seatsInfo = (() => {
    if (!featuredEvent.registrationRequired) return null;
    if (!featuredEvent.registrationOpen) return { label: "Registration closed", color: "text-red-600" };
    if (featuredEvent.availableSeats === -1) return { label: "Unlimited spots", color: "text-green-600" };
    if (featuredEvent.availableSeats === 0) return { label: "Fully booked", color: "text-red-500" };
    return { label: `${featuredEvent.availableSeats} spots left`, color: "text-blue-600" };
  })();

  return (
    <section className="py-14 bg-surface">
      <div className="container mx-auto px-4">
        {/* Section label */}
        <div className="mb-6 flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1.5 rounded-full">
            Featured Event
          </span>
        </div>

        <motion.article
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="relative overflow-hidden rounded-[28px] border border-primary/20 bg-card shadow-card"
        >
          <div className="grid lg:grid-cols-2">
            {/* Left — content */}
            <div className="relative p-7 md:p-10 lg:p-12 flex flex-col">
              <div className="absolute inset-y-0 left-0 w-1 bg-primary" />

              {/* Status badge */}
              {featuredEvent.registrationRequired && featuredEvent.registrationOpen && !isPast ? (
                <span className="inline-flex items-center rounded-full bg-success/15 px-4 py-1.5 text-sm font-semibold text-success self-start">
                  Registrations Open
                </span>
              ) : featuredEvent.registrationRequired && !isPast ? (
                <span className="inline-flex items-center rounded-full bg-red-50 px-4 py-1.5 text-sm font-semibold text-red-700 self-start">
                  Registration Closed
                </span>
              ) : isPast ? (
                <span className="inline-flex items-center rounded-full bg-muted px-4 py-1.5 text-sm font-semibold text-muted-foreground self-start">
                  Event Completed
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-primary/15 px-4 py-1.5 text-sm font-semibold text-primary self-start">
                  {featuredEvent.category}
                </span>
              )}

              <h2 className="mt-6 text-3xl md:text-4xl font-bold font-display text-foreground leading-tight">
                {featuredEvent.name}
              </h2>

              <p className="mt-4 text-muted-foreground max-w-xl text-base md:text-lg leading-relaxed line-clamp-3">
                {featuredEvent.description}
              </p>

              {/* Date & Venue */}
              <div className="mt-5 flex flex-wrap items-center gap-5 text-muted-foreground">
                <div className="inline-flex items-center gap-2 text-sm">
                  <CalendarDays className="h-4 w-4" />
                  <span>{format(eventDate, "EEEE, MMMM d, yyyy")}</span>
                </div>
                <div className="inline-flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4" />
                  <span>{featuredEvent.venue}</span>
                </div>
              </div>

              {/* Activity & Volunteer info chips */}
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Activities &amp; Competitions
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-green-50 text-green-700 border border-green-200">
                  <HandHeart className="h-3.5 w-3.5" />
                  Volunteer Opportunities
                </span>
                {seatsInfo && (
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 ${seatsInfo.color}`}>
                    <Users className="h-3.5 w-3.5" />
                    {seatsInfo.label}
                  </span>
                )}
              </div>

              {/* Countdown */}
              {hasCountdown && (
                <div className="mt-8 grid max-w-sm grid-cols-3 gap-3 text-center">
                  {[
                    { value: String(countdown.days).padStart(2, "0"), label: "Days" },
                    { value: String(countdown.hours).padStart(2, "0"), label: "Hours" },
                    { value: String(countdown.mins).padStart(2, "0"), label: "Mins" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-border bg-background px-3 py-3"
                    >
                      <div className="text-3xl font-bold font-display text-primary leading-none">
                        {item.value}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* CTA */}
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to={`/events/${featuredEvent.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  {featuredEvent.registrationRequired && featuredEvent.registrationOpen && !isPast ? "Register Now" : "View Event"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={`/events/${featuredEvent.id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-base font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <HandHeart className="h-4 w-4 text-green-600" />
                  Volunteer
                </Link>
              </div>
            </div>

            {/* Right — image */}
            <div className="relative min-h-[280px] md:min-h-[420px]">
              <img
                src={featuredEvent.imageUrl || "/images/events-hero.jpg"}
                alt={featuredEvent.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-black/5 to-transparent" />

              {/* Category pill on image */}
              <div className="absolute bottom-4 left-4">
                <span className="bg-black/60 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1.5 rounded-full">
                  {featuredEvent.category}
                </span>
              </div>
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  );
};

export default FeaturedEventCard;
