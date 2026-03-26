import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Calendar } from "lucide-react";
import { format } from "date-fns";
import { SectionLabel, SectionHeading, ViewAllButton } from "./SectionComponents";
import { eventManagementService } from "@/services/eventManagementService";
import type { PublicEvent } from "@/types/eventManagement";
import { Skeleton } from "@/components/ui/skeleton";

// Skeleton loading component for event cards
const EventCardSkeleton = () => (
  <div className="bg-card rounded-xl overflow-hidden shadow-card">
    <Skeleton className="h-40 w-full rounded-none" />
    <div className="p-4">
      <Skeleton className="h-5 w-20 rounded-full" />
      <Skeleton className="mt-2 h-4 w-full" />
      <Skeleton className="mt-1 h-4 w-2/3" />
      <Skeleton className="mt-2 h-4 w-24" />
    </div>
  </div>
);

const UpcomingEventsSection = () => {
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        // Prefer admin-selected home page events, but fallback to public events
        // so the section still renders when no events are curated yet.
        const homePageEvents = await eventManagementService.getHomePageEvents();
        const upcomingFromHomePage = homePageEvents.slice(1, 4);

        if (upcomingFromHomePage.length > 0) {
          setEvents(upcomingFromHomePage);
          return;
        }

        const publicEvents = await eventManagementService.getPublicEvents();
        const featuredId = homePageEvents[0]?.id;
        const fallbackEvents = publicEvents
          .filter((event) => event.id !== featuredId)
          .slice(0, 3);

        setEvents(fallbackEvents);
      } catch (error) {
        console.error("Failed to load upcoming events:", error);
        try {
          // Final fallback in case homepage endpoint fails.
          const publicEvents = await eventManagementService.getPublicEvents();
          setEvents(publicEvents.slice(0, 3));
        } catch (fallbackError) {
          console.error("Failed to load fallback public events:", fallbackError);
          setEvents([]);
        }
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="flex flex-col lg:flex-row gap-12 items-start">
          <div className="lg:w-1/3">
            <SectionLabel label="Upcoming" />
            <SectionHeading>Don't Miss What's Next</SectionHeading>
            <p className="text-muted-foreground mt-4">Stay updated with the latest happenings across campus.</p>
          </div>
          <div className="lg:w-2/3 grid md:grid-cols-3 gap-6">
            {loading ? (
              <>
                <EventCardSkeleton />
                <EventCardSkeleton />
                <EventCardSkeleton />
              </>
            ) : events.length === 0 ? (
              <div className="col-span-3 text-center py-12">
                <Calendar className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground">No upcoming events scheduled.</p>
                <Link to="/events" className="text-primary text-sm font-semibold mt-2 inline-flex items-center gap-1 hover:gap-2 transition-all">
                  Browse All Events <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              events.map((event, i) => {
                const eventDate = new Date(event.eventDate);
                const dateLabel = format(eventDate, "MMM dd").toUpperCase();
                const imageUrl = event.thumbnailUrl || event.imageUrl || "/images/events-hero.jpg";

                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-card rounded-xl overflow-hidden shadow-card hover:shadow-card-hover transition-all hover:-translate-y-1 group"
                  >
                    <div
                      className="relative h-40 bg-cover bg-center"
                      style={{ backgroundImage: `url('${imageUrl}')` }}
                    >
                      <div className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-lg">
                        {dateLabel}
                      </div>
                    </div>
                    <div className="p-4">
                      <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                        {event.category}
                      </span>
                      <h4 className="font-semibold text-foreground mt-2 text-sm font-sans line-clamp-2">
                        {event.name}
                      </h4>
                      <Link
                        to="/events"
                        className="text-primary text-xs font-semibold mt-2 inline-flex items-center gap-1 hover:gap-2 transition-all"
                      >
                        {event.registrationOpen ? "Register Now" : "Learn More"}{" "}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
        <div className="mt-10 text-center">
          <ViewAllButton to="/events" label="View All Events" />
        </div>
      </div>
    </section>
  );
};

export default UpcomingEventsSection;
