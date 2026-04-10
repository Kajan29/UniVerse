import { useEffect, useMemo, useState } from "react";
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
import UpcomingEventsSection from "@/components/landing/UpcomingEventsSection";
import FeaturedPostersSection from "@/components/landing/FeaturedPostersSection";
import { mediaGalleryService } from "@/services/mediaGalleryService";
import type { GalleryImage } from "@/types/media";

const Index = () => {
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [galleryError, setGalleryError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    const loadGalleryPreview = async () => {
      setGalleryLoading(true);
      setGalleryError(null);

      try {
        const data = await mediaGalleryService.list(false);
        if (!isActive) return;
        setGalleryImages(data.slice(0, 6));
      } catch (err: any) {
        if (!isActive) return;
        setGalleryError(err?.response?.data?.message || err?.message || "Unable to load gallery images.");
      } finally {
        if (isActive) {
          setGalleryLoading(false);
        }
      }
    };

    loadGalleryPreview();

    return () => {
      isActive = false;
    };
  }, []);

  const previewImages = useMemo(
    () => galleryImages.map((photo, index) => ({ ...photo, tall: index === 1 || index === 4 })),
    [galleryImages]
  );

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

      {/* Featured AI Posters Section */}
      <FeaturedPostersSection />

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
      <UpcomingEventsSection />

      {/* Gallery Preview */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <SectionLabel label="Gallery" />
            <SectionHeading>Life at Universe</SectionHeading>
          </div>
          {galleryLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={`gallery-skeleton-${index}`}
                  className={`rounded-xl bg-surface animate-pulse min-h-[180px] ${index === 1 || index === 4 ? "row-span-2" : ""}`}
                />
              ))}
            </div>
          ) : galleryError ? (
            <div className="max-w-3xl mx-auto rounded-xl border border-border bg-surface p-5 text-center">
              <p className="text-sm text-muted-foreground">{galleryError}</p>
            </div>
          ) : previewImages.length === 0 ? (
            <div className="max-w-3xl mx-auto rounded-xl border border-border bg-surface p-5 text-center">
              <p className="text-sm text-muted-foreground">No gallery images are available yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              {previewImages.map((photo, i) => {
                const isAiImage = photo.tags?.some((tag) => tag.toLowerCase().includes("ai")) || photo.category.toLowerCase().includes("ai");

                return (
                  <motion.div
                    key={photo.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08 }}
                    className={`relative group rounded-xl overflow-hidden cursor-pointer ${photo.tall ? "row-span-2" : ""}`}
                  >
                    <img src={photo.imageURL} alt={photo.title} className="w-full h-full object-cover min-h-[180px]" loading="lazy" />
                    <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/70 transition-all duration-300 flex items-center justify-center px-3 text-center">
                      <span className="text-primary-foreground font-semibold opacity-0 group-hover:opacity-100 transition-opacity text-sm">
                        {photo.title}
                      </span>
                    </div>
                    <span className="absolute bottom-2 left-2 bg-navy/80 text-navy-foreground text-xs px-2 py-1 rounded-full">
                      {photo.category}
                    </span>
                    {isAiImage && (
                      <span className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-full">
                        AI
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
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
