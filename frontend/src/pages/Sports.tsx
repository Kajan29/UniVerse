import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";
import { Button } from "@/components/ui/button";
import { sportsHubService } from "@/services/sportsHubService";
import type { SportCard } from "@/types/sportsHub";

const relatedPages = [
  {
    title: "Cricket Live Scores",
    description: "Track live cricket scores, upcoming fixtures, and match details in real time.",
    path: "/sports/cricket/live",
    cta: "Open Cricket Live",
    icon: "🏏",
  },
  {
    title: "Sports Facilities",
    description: "Browse all available grounds, courts and indoor venues with live availability.",
    path: "/sports-manage/facilities",
    cta: "Open Facilities",
    icon: "🏟️",
  },
  {
    title: "Join a Team",
    description: "Apply to join your sport team and start training with your squad.",
    path: "/team-management/join",
    cta: "Go to Team Join",
    icon: "🤝",
  },
  {
    title: "My Team Requests",
    description: "Track your join request progress and get updates from captains and coaches.",
    path: "/team-management/request-status",
    cta: "View Request Status",
    icon: "📋",
  },
];

const Sports = () => {
  const [sports, setSports] = useState<SportCard[]>([]);
  const [loadingSports, setLoadingSports] = useState(true);

  useEffect(() => {
    const loadSports = async () => {
      try {
        setLoadingSports(true);
        setSports(await sportsHubService.getSports());
      } finally {
        setLoadingSports(false);
      }
    };

    loadSports();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/sports-hero.jpg"
        title={<>Sports at <span className="text-primary">Universe</span></>}
        subtitle="Court booking, training sessions and team management"
        breadcrumb={{ label: "Home", current: "Sports" }}
        minHeight="min-h-[60vh]"
        badge={
          <span className="inline-flex items-center gap-2 bg-success/20 text-success text-sm font-semibold px-4 py-2 rounded-full">
            <span className="w-2 h-2 bg-success rounded-full animate-live-pulse" /> Booking Open Now
          </span>
        }
      />

      {/* Sports Categories */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <SectionLabel label="Categories" />
          <SectionHeading>Choose Your Sport</SectionHeading>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-8">
            {loadingSports ? (
              <p className="col-span-full text-sm text-muted-foreground">Loading sports...</p>
            ) : (
              sports.map((sport) => (
                <Link
                  to={`/sports/${sport.id}`}
                  key={sport.id}
                  className="bg-card rounded-xl p-6 text-center shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all cursor-pointer"
                >
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-2xl mb-3">
                    {sport.icon}
                  </div>
                  <h4 className="font-semibold text-foreground text-sm font-sans">{sport.name}</h4>
                  <p className="text-xs text-muted-foreground mt-1">{sport.totalMatchesPlayed} matches played</p>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Pages */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <SectionLabel label="Related Pages" />
          <SectionHeading>Sports Services & Pages</SectionHeading>
          <p className="text-muted-foreground mt-2 max-w-2xl">
            Quick access to sports facilities and team management pages.
          </p>

          <div className="grid md:grid-cols-3 gap-5 mt-8">
            {relatedPages.map((page) => (
              <div key={page.path} className="bg-card border border-border rounded-xl p-6 shadow-card hover:shadow-card-hover transition-all">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl mb-4">
                  {page.icon}
                </div>
                <h3 className="text-lg font-bold text-foreground">{page.title}</h3>
                <p className="text-sm text-muted-foreground mt-2 min-h-[44px]">{page.description}</p>
                <Button asChild variant="outline" className="mt-5 w-full">
                  <Link to={page.path}>{page.cta}</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Sports;
