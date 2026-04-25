import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, Clock3, HandHeart, MapPin, Users2 } from "lucide-react";
import { format } from "date-fns";
import { eventManagementService } from "@/services/eventManagementService";
import type { HomePageRequestHighlight } from "@/types/eventManagement";
import { SectionHeading, SectionLabel, ViewAllButton } from "./SectionComponents";
import { Skeleton } from "@/components/ui/skeleton";

const RequestCardSkeleton = () => (
  <div className="overflow-hidden rounded-[28px] border border-border bg-card p-5 shadow-sm">
    <Skeleton className="h-5 w-28 rounded-full" />
    <Skeleton className="mt-4 h-7 w-3/4" />
    <Skeleton className="mt-2 h-4 w-full" />
    <Skeleton className="mt-2 h-4 w-5/6" />
    <div className="mt-5 grid gap-2">
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-4 w-1/3" />
    </div>
    <Skeleton className="mt-6 h-10 w-full rounded-xl" />
  </div>
);

const requestConfig = {
  Volunteer: {
    label: "Volunteer Request",
    accent: "from-emerald-500/20 via-green-500/10 to-transparent",
    chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: HandHeart,
  },
  Activity: {
    label: "Activity Join",
    accent: "from-amber-500/20 via-orange-500/10 to-transparent",
    chip: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Users2,
  },
} as const;

export default function HomepageUrgentRequestsSection() {
  const [requests, setRequests] = useState<HomePageRequestHighlight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadRequests = async () => {
      try {
        const data = await eventManagementService.getHomePageRequests();
        if (!isMounted) {
          return;
        }

        setRequests(data);
      } catch {
        if (!isMounted) {
          return;
        }

        setRequests([]);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadRequests();

    return () => {
      isMounted = false;
    };
  }, []);

  const groupedSummary = useMemo(() => {
    const volunteerCount = requests.filter((item) => item.requestType === "Volunteer").length;
    const activityCount = requests.filter((item) => item.requestType === "Activity").length;

    return { volunteerCount, activityCount };
  }, [requests]);

  if (!loading && requests.length === 0) {
    return null;
  }

  return (
    <section className="overflow-hidden bg-gradient-to-b from-background via-surface/50 to-background py-20">
      <div className="container mx-auto px-4">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <SectionLabel label="Urgent Requests" />
            <SectionHeading>Campus Teams Need Help Right Now</SectionHeading>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              Events approved for the home page can highlight their most urgent volunteer calls and open activity spots here.
            </p>
          </div>

          {!loading && (
            <div className="grid grid-cols-2 gap-3 sm:min-w-[280px]">
              <div className="rounded-2xl border border-emerald-200 bg-white/80 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Volunteer Calls</p>
                <p className="mt-2 text-3xl font-bold text-foreground">{groupedSummary.volunteerCount}</p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-white/80 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Activity Spots</p>
                <p className="mt-2 text-3xl font-bold text-foreground">{groupedSummary.activityCount}</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, index) => <RequestCardSkeleton key={`request-skeleton-${index}`} />)
            : requests.map((request, index) => {
                const config = requestConfig[request.requestType];
                const Icon = config.icon;
                const imageUrl = request.eventImageUrl || "/images/events-hero.jpg";

                return (
                  <motion.article
                    key={request.id}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: index * 0.08 }}
                    className="group relative overflow-hidden rounded-[28px] border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${config.accent}`} />
                    <div
                      className="absolute right-0 top-0 h-36 w-36 rounded-bl-[32px] bg-cover bg-center opacity-25 transition-opacity duration-300 group-hover:opacity-35"
                      style={{ backgroundImage: `url('${imageUrl}')` }}
                    />

                    <div className="relative p-6">
                      <div className="flex items-start justify-between gap-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${config.chip}`}>
                          <Icon className="h-3.5 w-3.5" />
                          {config.label}
                        </span>
                        <span className="rounded-full bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
                          {request.category}
                        </span>
                      </div>

                      <h3 className="mt-5 text-xl font-semibold leading-tight text-foreground">{request.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{request.description}</p>

                      <div className="mt-5 space-y-2.5 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4 text-primary" />
                          <span>{format(new Date(request.startsAt), "EEE, MMM d - h:mm a")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-primary" />
                          <span className="line-clamp-1">{request.eventName} - {request.venue}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock3 className="h-4 w-4 text-primary" />
                          <span>{request.availabilityLabel}</span>
                        </div>
                      </div>

                      <Link
                        to={`/events/${request.eventId}`}
                        className="mt-6 inline-flex w-full items-center justify-between rounded-2xl border border-border bg-background/90 px-4 py-3 text-sm font-semibold text-foreground transition-all hover:border-primary/40 hover:bg-background"
                      >
                        <span>{request.ctaLabel}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
        </div>

        {!loading && (
          <div className="mt-10 text-center">
            <ViewAllButton to="/events" label="Explore Event Requests" />
          </div>
        )}
      </div>
    </section>
  );
}
