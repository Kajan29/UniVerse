import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { format, differenceInDays, differenceInHours, differenceInMinutes } from "date-fns";
import { eventManagementService } from "@/services/eventManagementService";
import type { PublicEvent } from "@/types/eventManagement";
import { Skeleton } from "@/components/ui/skeleton";

// Skeleton loading component for FeaturedEventCard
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
        // Try homepage events first (admin-selected), then featured events
        // No fallback to public events - only show events admin has explicitly approved
        const homePageEvents = await eventManagementService.getHomePageEvents();
        if (homePageEvents.length > 0) {
          setFeaturedEvent(homePageEvents[0]);
        } else {
          const featured = await eventManagementService.getFeaturedEvents();
          if (featured.length > 0) {
            setFeaturedEvent(featured[0]);
          }
          // If no homepage or featured events, featuredEvent stays null (no fallback)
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

    const days = differenceInDays(eventDate, now);
    const hours = differenceInHours(eventDate, now) % 24;
    const mins = differenceInMinutes(eventDate, now) % 60;
    return { days, hours, mins };
  }, [featuredEvent]);

  // Show skeleton while loading
  if (loading) {
    return <FeaturedEventSkeleton />;
  }

  if (!featuredEvent) {
    return null;
  }

  const eventDate = new Date(featuredEvent.eventDate);
  const isPast = eventDate < new Date();

  return (
    <section className="py-14 bg-surface">
      <div className="container mx-auto px-4">
        <motion.article
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="relative overflow-hidden rounded-[28px] border border-primary/20 bg-card shadow-card"
        >
          <div className="grid lg:grid-cols-2">
            <div className="relative p-7 md:p-10 lg:p-12">
              <div className="absolute inset-y-0 left-0 w-1 bg-primary" />

              {featuredEvent.registrationOpen && !isPast ? (
                <span className="inline-flex items-center rounded-full bg-success/15 px-4 py-1.5 text-sm font-semibold text-success">
                  Registrations Open
                </span>
              ) : isPast ? (
                <span className="inline-flex items-center rounded-full bg-muted px-4 py-1.5 text-sm font-semibold text-muted-foreground">
                  Event Completed
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-primary/15 px-4 py-1.5 text-sm font-semibold text-primary">
                  {featuredEvent.category}
                </span>
              )}

              <h2 className="mt-6 text-3xl md:text-4xl font-bold font-display text-foreground leading-tight">
                {featuredEvent.name}
              </h2>

              <p className="mt-4 text-muted-foreground max-w-xl text-base md:text-lg leading-relaxed line-clamp-3">
                {featuredEvent.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-muted-foreground">
                <div className="inline-flex items-center gap-2 text-base">
                  <CalendarDays className="h-5 w-5" />
                  <span>{format(eventDate, "EEEE, MMMM d, yyyy")}</span>
                </div>
                <div className="inline-flex items-center gap-2 text-base">
                  <MapPin className="h-5 w-5" />
                  <span>{featuredEvent.venue}</span>
                </div>
              </div>

              {!isPast && (countdown.days > 0 || countdown.hours > 0 || countdown.mins > 0) && (
                <div className="mt-8 grid max-w-sm grid-cols-3 gap-3 text-center">
                  {[
                    { value: String(countdown.days).padStart(2, "0"), label: "Days" },
                    { value: String(countdown.hours).padStart(2, "0"), label: "Hours" },
                    { value: String(countdown.mins).padStart(2, "0"), label: "Mins" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-border bg-background px-3 py-2.5">
                      <div className="text-3xl font-bold font-display text-primary leading-none">{item.value}</div>
                      <div className="mt-1 text-sm text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>
              )}

              <Link
                to={`/events`}
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {featuredEvent.registrationOpen && !isPast ? "Register Now" : "View Event"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="relative min-h-[280px] md:min-h-[420px]">
              <img
                src={featuredEvent.imageUrl || "/images/events-hero.jpg"}
                alt={featuredEvent.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-black/5 to-transparent" />
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  );
};

export default FeaturedEventCard;
