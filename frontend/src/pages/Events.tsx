import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, ArrowRight, Clock } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";
import { Button } from "@/components/ui/button";

const categoryFilters = ["All", "Academic", "Cultural", "Sports", "Club", "Workshops"];

const eventsData = [
  { title: "Inter-University Cricket Finals", date: "MAR 15", category: "Sports", seats: 120, img: "/images/sports-cricket.jpg" },
  { title: "AI Poster Design Workshop", date: "MAR 22", category: "Workshops", seats: 30, img: "/images/gallery-5.jpg" },
  { title: "Annual Cultural Festival", date: "APR 05", category: "Cultural", seats: 500, img: "/images/events-hero.jpg" },
  { title: "Hackathon 2026", date: "APR 10", category: "Academic", seats: 80, img: "/images/gallery-3.jpg" },
  { title: "Basketball Championship", date: "APR 15", category: "Sports", seats: 200, img: "/images/sports-basketball.jpg" },
  { title: "Photography Club Exhibition", date: "APR 20", category: "Club", seats: 0, img: "/images/gallery-1.jpg" },
];

const pastEvents = [
  { title: "Welcome Week 2026", date: "Jan 10", attendance: 850 },
  { title: "Tech Talk: AI in Education", date: "Feb 05", attendance: 120 },
  { title: "Swimming Gala", date: "Feb 18", attendance: 300 },
];

const Events = () => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = eventsData
    .filter(e => activeFilter === "All" || e.category === activeFilter)
    .filter(e => e.title.toLowerCase().includes(search.toLowerCase()));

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
            placeholder="🔍 Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-primary-foreground/10 border border-primary-foreground/20 rounded-l-full px-5 py-3 text-primary-foreground text-sm placeholder:text-primary-foreground/40"
          />
          <Button className="rounded-r-full rounded-l-none px-6">Search</Button>
        </div>
      </HeroSection>

      {/* Filters + Grid */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap gap-2 mb-8">
            {categoryFilters.map((cat) => (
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
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((event, i) => (
              <div key={i} className="bg-card rounded-xl overflow-hidden shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all">
                <div className="relative h-44 bg-cover bg-center" style={{ backgroundImage: `url('${event.img}')` }}>
                  <div className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-lg">{event.date}</div>
                </div>
                <div className="p-5">
                  <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">{event.category}</span>
                  <h4 className="font-semibold text-foreground mt-2 font-sans">{event.title}</h4>
                  <div className="flex items-center justify-between mt-4">
                    <span className={`text-xs font-semibold ${event.seats > 0 ? "text-success" : "text-destructive"}`}>
                      {event.seats > 0 ? `${event.seats} seats available` : "Registration closed"}
                    </span>
                    <Button size="sm" disabled={event.seats === 0}>Register →</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Event */}
      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4">
          <div className="bg-card rounded-xl overflow-hidden shadow-card border-l-4 border-l-primary">
            <div className="grid lg:grid-cols-2">
              <div className="p-8 lg:p-12 flex flex-col justify-center">
                <span className="text-xs font-bold text-success bg-success/10 px-3 py-1 rounded-full w-fit mb-4">🔥 Registrations Open</span>
                <h3 className="text-2xl md:text-3xl font-bold font-display text-foreground mb-4">Annual Cultural Festival 2026</h3>
                <p className="text-muted-foreground text-sm mb-6">Join us for the biggest cultural celebration of the year featuring performances, food stalls, art exhibitions, and more.</p>
                <div className="flex gap-6 mb-6">
                  {[{ label: "Days", value: "37" }, { label: "Hours", value: "08" }, { label: "Mins", value: "42" }].map((t) => (
                    <div key={t.label} className="text-center">
                      <div className="text-3xl font-bold text-primary font-display">{t.value}</div>
                      <div className="text-xs text-muted-foreground">{t.label}</div>
                    </div>
                  ))}
                </div>
                <Button size="lg" className="w-fit">Register Now →</Button>
              </div>
              <div className="h-64 lg:h-auto bg-cover bg-center" style={{ backgroundImage: "url('/images/events-hero.jpg')" }} />
            </div>
          </div>
        </div>
      </section>

      {/* Past Events */}
      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4">
          <SectionLabel label="Archive" />
          <SectionHeading>Past Events</SectionHeading>
          <div className="mt-8 space-y-3">
            {pastEvents.map((event, i) => (
              <div key={i} className="bg-card rounded-lg p-4 flex items-center justify-between shadow-card">
                <div className="flex items-center gap-4">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h4 className="font-semibold text-foreground text-sm font-sans">{event.title}</h4>
                    <span className="text-xs text-muted-foreground">{event.date} · {event.attendance} attended</span>
                  </div>
                </div>
                <Link to="#" className="text-primary text-sm font-semibold inline-flex items-center gap-1 hover:gap-2 transition-all">
                  View Recap <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Events;
