import { Link } from "react-router-dom";
import { ArrowRight, ArrowDown, Trophy, Camera, PartyPopper } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import StatCounter from "@/components/landing/StatCounter";
import AnnouncementTicker from "@/components/landing/AnnouncementTicker";
import { SectionLabel, SectionHeading, ViewAllButton } from "@/components/landing/SectionComponents";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import StudyPlaceBooking from "@/components/landing/StudyPlaceBooking";
import FeaturedEventCard from "@/components/landing/FeaturedEventCard";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        <motion.div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/hero-campus.jpg')" }}
          initial={{ scale: 1.15 }}
          animate={{ scale: 1 }}
          transition={{ duration: 8, ease: "easeOut" }}
        />
        <div className="absolute inset-0 bg-navy/75" />

        {/* Floating particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-primary/30 rounded-full"
              style={{ left: `${10 + i * 15}%`, top: `${20 + (i % 3) * 25}%` }}
              animate={{ y: [0, -40, 0], opacity: [0.2, 0.8, 0.2] }}
              transition={{ duration: 3 + i * 0.5, repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }}
            />
          ))}
        </div>

        <div className="relative container mx-auto px-4 pt-16 grid lg:grid-cols-5 gap-12 items-center">
          <div className="lg:col-span-3">
            <motion.span
              className="inline-flex items-center gap-2 bg-primary/20 text-primary-foreground text-sm font-semibold px-4 py-2 rounded-full mb-6"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2, type: "spring" }}
            >
              🎓 Welcome to Universe
            </motion.span>
            <motion.h1
              className="text-5xl md:text-6xl lg:text-7xl font-bold font-display text-primary-foreground leading-tight mb-6"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
            >
              Empowering Minds,<br />
              <span className="text-primary">Building Futures</span>
            </motion.h1>
            <motion.p
              className="text-lg text-primary-foreground/80 max-w-xl mb-8 font-sans"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              Your complete university hub — sports, events, gallery, and beyond — all in one place.
            </motion.p>
            <motion.div
              className="flex flex-wrap gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.7 }}
            >
              <Button variant="hero" size="lg" asChild>
                <Link to="/about">Explore Campus →</Link>
              </Button>
              <Button variant="heroGhost" size="lg" asChild>
                <Link to="/about">Learn More</Link>
              </Button>
            </motion.div>
          </div>
          <motion.div
            className="lg:col-span-2 grid grid-cols-2 gap-4"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <StatCounter end={1200} suffix="+" label="Students" />
            <StatCounter end={48} label="Sports Teams" />
            <StatCounter end={200} suffix="+" label="Events/Year" />
            <StatCounter end={15} label="Clubs" />
          </motion.div>
        </div>
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <ArrowDown className="h-6 w-6 text-primary" />
        </motion.div>
      </section>

      {/* Announcement Ticker */}
      <AnnouncementTicker />

      {/* Quick Navigation Cards */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Trophy, title: "Sports", desc: "Join teams, track tournaments & live scores", path: "/sports", img: "/images/sports-hero.jpg" },
              { icon: Camera, title: "Gallery", desc: "Explore campus moments & AI-generated media", path: "/gallery", img: "/images/gallery-hero.jpg" },
              { icon: PartyPopper, title: "Events", desc: "Register for events, manage committees", path: "/events", img: "/images/events-hero.jpg" },
            ].map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
              >
                <Link
                  to={card.path}
                  className="group relative rounded-2xl overflow-hidden h-80 flex items-end transition-transform duration-300 hover:-translate-y-2 block"
                >
                  <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${card.img}')` }} />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-transparent group-hover:from-primary/90 group-hover:via-primary/40 transition-all duration-300" />
                  <div className="relative p-6 w-full">
                    <card.icon className="h-8 w-8 text-primary-foreground mb-3" />
                    <h3 className="text-2xl font-bold font-display text-primary-foreground mb-1">{card.title}</h3>
                    <p className="text-sm text-primary-foreground/80">{card.desc}</p>
                    <div className="mt-3 inline-flex items-center gap-1 text-primary-foreground text-sm font-semibold group-hover:gap-3 transition-all">
                      View {card.title} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Event */}
      <FeaturedEventCard />

      {/* Study Place Booking */}
      <StudyPlaceBooking />

      {/* Upcoming Events Preview */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-12 items-start">
            <div className="lg:w-1/3">
              <SectionLabel label="Upcoming" />
              <SectionHeading>Don't Miss What's Next</SectionHeading>
              <p className="text-muted-foreground mt-4">Stay updated with the latest happenings across campus.</p>
            </div>
            <div className="lg:w-2/3 grid md:grid-cols-3 gap-6">
              {[
                { date: "MAR 15", title: "Inter-University Cricket Finals", category: "Sports", img: "/images/sports-cricket.jpg" },
                { date: "MAR 22", title: "AI Poster Design Workshop", category: "Academic", img: "/images/gallery-5.jpg" },
                { date: "APR 05", title: "Annual Cultural Festival", category: "Cultural", img: "/images/events-hero.jpg" },
              ].map((event, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-card rounded-xl overflow-hidden shadow-card hover:shadow-card-hover transition-all hover:-translate-y-1 group"
                >
                  <div className="relative h-40 bg-cover bg-center" style={{ backgroundImage: `url('${event.img}')` }}>
                    <div className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-lg">
                      {event.date}
                    </div>
                  </div>
                  <div className="p-4">
                    <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">{event.category}</span>
                    <h4 className="font-semibold text-foreground mt-2 text-sm font-sans">{event.title}</h4>
                    <Link to="/events" className="text-primary text-xs font-semibold mt-2 inline-flex items-center gap-1 hover:gap-2 transition-all">
                      Register Now <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          <div className="mt-10 text-center">
            <ViewAllButton to="/events" label="View All Events" />
          </div>
        </div>
      </section>

      {/* Sports Highlights */}
      <section className="py-20 bg-navy">
        <div className="container mx-auto px-4">
          <SectionLabel label="Sports" />
          <SectionHeading className="text-navy-foreground">Universe Sports Universe</SectionHeading>
          <div className="grid lg:grid-cols-2 gap-8 mt-10">
            <div className="bg-navy-foreground/5 border border-navy-foreground/10 rounded-xl overflow-hidden border-l-4 border-l-primary">
              <div className="relative h-56 bg-cover bg-center" style={{ backgroundImage: "url('/images/sports-cricket.jpg')" }}>
                <div className="absolute top-3 right-3 flex items-center gap-2 bg-success/90 text-success-foreground text-xs font-bold px-3 py-1 rounded-full">
                  <span className="w-2 h-2 bg-success-foreground rounded-full animate-live-pulse" /> LIVE
                </div>
              </div>
              <div className="p-5">
                <h4 className="text-lg font-bold text-navy-foreground font-sans">Inter-University Cricket Tournament 2026</h4>
                <div className="flex items-center justify-between mt-4 bg-navy-foreground/5 rounded-lg p-3">
                  <div className="text-center">
                    <div className="text-sm font-bold text-navy-foreground">Universe XI</div>
                    <div className="text-2xl font-bold text-primary">245/6</div>
                  </div>
                  <span className="text-xs text-navy-foreground/50 font-semibold">VS</span>
                  <div className="text-center">
                    <div className="text-sm font-bold text-navy-foreground">Royal Lions</div>
                    <div className="text-2xl font-bold text-navy-foreground/70">198/10</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {[
                { team1: "Universe FC", team2: "City Eagles", score1: "3", score2: "1", sport: "Football", date: "Feb 28" },
                { team1: "Universe Hoops", team2: "Thunder Hawks", score1: "78", score2: "65", sport: "Basketball", date: "Feb 25" },
                { team1: "Universe Smash", team2: "Net Masters", score1: "21-15", score2: "21-18", sport: "Badminton", date: "Feb 22" },
              ].map((match, i) => (
                <div key={i} className="bg-navy-foreground/5 border border-navy-foreground/10 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-primary font-semibold">{match.sport}</span>
                    <div className="text-sm text-navy-foreground font-semibold mt-1">{match.team1} vs {match.team2}</div>
                    <span className="text-xs text-navy-foreground/50">{match.date}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-primary">{match.score1}</span>
                    <span className="text-xs text-navy-foreground/50 mx-1">-</span>
                    <span className="text-lg font-bold text-navy-foreground/70">{match.score2}</span>
                  </div>
                </div>
              ))}
              <div className="mt-2 text-center">
                <ViewAllButton to="/sports" label="Explore All Sports" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Preview */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <SectionLabel label="Gallery" />
            <SectionHeading>Life at Universe</SectionHeading>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {[
              { img: "/images/gallery-1.jpg", title: "Campus Autumn", tall: false },
              { img: "/images/gallery-2.jpg", title: "Graduation Day", tall: true },
              { img: "/images/gallery-3.jpg", title: "Robotics Lab", tall: false },
              { img: "/images/gallery-4.jpg", title: "Cultural Night", tall: false },
              { img: "/images/gallery-5.jpg", title: "Tech Fest Poster", tall: true, ai: true },
              { img: "/images/sports-basketball.jpg", title: "Basketball Action", tall: false },
            ].map((photo, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className={`relative group rounded-xl overflow-hidden cursor-pointer ${photo.tall ? "row-span-2" : ""}`}
              >
                <img src={photo.img} alt={photo.title} className="w-full h-full object-cover min-h-[180px]" loading="lazy" />
                <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/70 transition-all duration-300 flex items-center justify-center">
                  <span className="text-primary-foreground font-semibold opacity-0 group-hover:opacity-100 transition-opacity text-sm">
                    {photo.title}
                  </span>
                </div>
                {photo.ai && (
                  <span className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-full">
                    🤖 AI Generated
                  </span>
                )}
              </motion.div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <ViewAllButton to="/gallery" label="View Full Gallery" />
          </div>
        </div>
      </section>

      {/* About Snippet */}
      <section className="py-20 bg-surface">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              className="relative"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="grid grid-cols-2 gap-4">
                <img src="/images/about-hero.jpg" alt="Campus building" className="rounded-xl border-2 border-primary/20 w-full h-48 object-cover" />
                <img src="/images/gallery-hero.jpg" alt="Library" className="rounded-xl border-2 border-primary/20 w-full h-48 object-cover mt-8" />
                <img src="/images/hero-campus.jpg" alt="Campus aerial" className="rounded-xl border-2 border-primary/20 w-full h-48 object-cover col-span-2" />
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <SectionLabel label="About Universe" />
              <SectionHeading>A Campus Built for the Future</SectionHeading>
              <p className="text-muted-foreground mt-4 leading-relaxed">
                Universe is more than a platform — it's your campus, connected. We bring together sports management,
                event coordination, gallery exhibitions, and community engagement into one unified experience.
              </p>
              <div className="grid grid-cols-2 gap-4 mt-8">
                {[
                  { label: "Est.", value: "2020" },
                  { label: "Students", value: "1,200+" },
                  { label: "Faculty", value: "50+" },
                  { label: "Programs", value: "100+" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-card rounded-lg p-4 shadow-card">
                    <div className="text-2xl font-bold text-primary font-display">{stat.value}</div>
                    <div className="text-xs text-muted-foreground">{stat.label}</div>
                  </div>
                ))}
              </div>
              <Link to="/about" className="inline-flex items-center gap-2 text-primary font-semibold mt-6 hover:gap-3 transition-all text-sm">
                Learn More About Us <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
