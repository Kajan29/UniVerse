import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  House,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading, SectionLabel } from "@/components/landing/SectionComponents";

interface EventRelatedPagesProps {
  label?: string;
  heading?: string;
  description?: string;
}

interface RelatedPageItem {
  title: string;
  description: string;
  path: string;
  cta: string;
  icon: LucideIcon;
  accentClass: string;
}

const relatedPages: RelatedPageItem[] = [
  {
    title: "Home Page",
    description: "Return to the main campus landing page to see featured events, urgent requests, and university highlights.",
    path: "/",
    cta: "Open Home",
    icon: House,
    accentClass: "from-rose-500/15 via-orange-500/10 to-transparent text-rose-700",
  },
  {
    title: "All Events",
    description: "Jump back to the main events hub to browse more upcoming campus experiences.",
    path: "/events",
    cta: "Browse Events",
    icon: CalendarDays,
    accentClass: "from-amber-500/15 via-orange-500/10 to-transparent text-amber-700",
  },
  {
    title: "Campus Gallery",
    description: "Explore photos and highlights from university programs, celebrations, and student life.",
    path: "/gallery",
    cta: "Open Gallery",
    icon: Camera,
    accentClass: "from-sky-500/15 via-cyan-500/10 to-transparent text-sky-700",
  },
  {
    title: "Sports Pages",
    description: "Check sports activities, facilities, and team pages connected to campus events and clubs.",
    path: "/sports",
    cta: "Visit Sports",
    icon: ShieldCheck,
    accentClass: "from-emerald-500/15 via-teal-500/10 to-transparent text-emerald-700",
  },
];

export default function EventRelatedPages({
  label = "Related Pages",
  heading = "Explore More Around Campus",
  description = "Move between the public pages students usually open before joining an event, volunteering, or exploring campus life.",
}: EventRelatedPagesProps) {
  return (
    <section className="py-16 bg-surface">
      <div className="container mx-auto px-4">
        <SectionLabel label={label} />
        <SectionHeading>{heading}</SectionHeading>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">{description}</p>

        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {relatedPages.map((page) => {
            const Icon = page.icon;

            return (
              <div
                key={page.path}
                className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${page.accentClass} opacity-80`} />
                <div className="relative">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/60 bg-white/80 shadow-sm backdrop-blur">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold text-foreground">{page.title}</h3>
                  <p className="mt-2 min-h-[88px] text-sm leading-6 text-muted-foreground">{page.description}</p>
                  <Button asChild variant="outline" className="mt-5 w-full justify-between rounded-xl">
                    <Link to={page.path}>
                      {page.cta}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
