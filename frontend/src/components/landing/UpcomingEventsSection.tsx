import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Calendar, LayoutDashboard, HandHeart, MapPin } from "lucide-react";
import { format } from "date-fns";
import { SectionLabel, SectionHeading, ViewAllButton } from "./SectionComponents";
import { eventManagementService } from "@/services/eventManagementService";
import type { PublicEvent } from "@/types/eventManagement";
import { Skeleton } from "@/components/ui/skeleton";

const EventCardSkeleton = () => (
  <div className="bg-card rounded-xl overflow-hidden shadow-card">
    <Skeleton className="h-44 w-full rounded-none" />
    <div className="p-4 space-y-2">
      <Skeleton className="h-5 w-20 rounded-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <Skeleton className="h-4 w-28 mt-2" />
    </div>
  </div>
);

const categoryColors: Record<string, string> = {
  Academic: "bg-blue-100 text-blue-700",
  Cultural: "bg-pink-100 text-pink-700",
  Sports: "bg-green-100 text-green-700",
  Club: "bg-violet-100 text-violet-700",
  Workshops: "bg-amber-100 text-amber-700",
  Social: "bg-teal-100 text-teal-700",
  Career: "bg-indigo-100 text-indigo-700",
  Other: "bg-gray-100 text-gray-700",
};

const UpcomingEventsSection = () => {
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEvents = async () => {
      try {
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
          const publicEvents = await eventManagementService.getPublicEvents();
          setEvents(publicEvents.slice(0, 3));
        } catch {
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
            <p className="text-muted-foreground mt-4 leading-relaxed">
              Stay updated with the latest events happening across campus. Join activities, volunteer, and be part of the action.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <LayoutDashboard className="h-4 w-4 text-violet-500" />
                <span>Multiple activities per event</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <HandHeart className="h-4 w-4 text-green-500" />
                <span>Volunteer opportunities available</span>
              </div>
            </div>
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
                <Link
                  to="/events"
                  className="text-primary text-sm font-semibold mt-2 inline-flex items-center gap-1 hover:gap-2 transition-all"
                >
                  Browse All Events <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              events.map((event, i) => {
                const eventDate = new Date(event.eventDate);
                const dateLabel = format(eventDate, "MMM dd").toUpperCase();
                const imageUrl = event.thumbnailUrl || event.imageUrl || "/images/events-hero.jpg";
                const catColor = categoryColors[event.category] ?? "bg-gray-100 text-gray-700";
                const availableSeats = event.availableSeats;
                const seatsLeft =
                  !event.registrationRequired
                    ? null
                    : !event.registrationOpen
                    ? "Registration closed"
                    : availableSeats === -1
                    ? "Registration open"
                    : availableSeats === 0
                    ? "Full"
                    : `${availableSeats} seats left`;

                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-card rounded-xl overflow-hidden shadow-card hover:shadow-card-hover transition-all hover:-translate-y-1 group flex flex-col"
                  >
                    {/* Image */}
                    <div
                      className="relative h-44 bg-cover bg-center flex-shrink-0"
                      style={{ backgroundImage: `url('${imageUrl}')` }}
                    >
                      {/* Date label */}
                      <div className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-lg shadow">
                        {dateLabel}
                      </div>
                      {/* Registration status */}
                      {event.registrationRequired && event.registrationOpen && (
                        <div className="absolute top-3 right-3 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-lg shadow">
                          Open
                        </div>
                      )}
                      {/* Gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                      {/* Venue at bottom */}
                      <div className="absolute bottom-2 left-3 flex items-center gap-1 text-white/90 text-xs">
                        <MapPin className="h-3 w-3" />
                        <span className="truncate max-w-[140px]">{event.venue}</span>
                      </div>
                    </div>

                    {/* Body */}
                    <div className="p-4 flex flex-col flex-1">
                      {/* Category */}
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full self-start ${catColor}`}>
                        {event.category}
                      </span>

                      {/* Title */}
                      <h4 className="font-semibold text-foreground mt-2 text-sm font-sans line-clamp-2 flex-1">
                        {event.name}
                      </h4>

                      {/* Info badges */}
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {seatsLeft && (
                          <span className={`text-xs px-2 py-0.5 rounded-full border font-medium
                            ${seatsLeft === "Full" || seatsLeft === "Registration closed"
                              ? "bg-red-50 text-red-600 border-red-200"
                              : "bg-blue-50 text-blue-600 border-blue-200"}`}>
                            {seatsLeft === "Full" ? "Full" : seatsLeft}
                          </span>
                        )}
                        {event.registrationRequired && event.registrationOpen && availableSeats !== 0 && (
                          <span className="text-xs px-2 py-0.5 rounded-full border bg-violet-50 text-violet-600 border-violet-200 font-medium">
                            Registration Required
                          </span>
                        )}
                      </div>

                      {/* CTA */}
                      <Link
                        to={`/events/${event.id}`}
                        className="mt-3 text-primary text-xs font-semibold inline-flex items-center gap-1 hover:gap-2 transition-all group-hover:text-primary/80"
                      >
                        {event.registrationRequired && event.registrationOpen ? "Register Now" : "Learn More"}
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
