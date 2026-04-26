import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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
import HomepageUrgentRequestsSection from "@/components/landing/HomepageUrgentRequestsSection";
import UpcomingEventsSection from "@/components/landing/UpcomingEventsSection";
import FeaturedPostersSection from "@/components/landing/FeaturedPostersSection";
import PublishedHeroSection from "@/components/landing/PublishedHeroSection";
import { mediaGalleryService } from "@/services/mediaGalleryService";
import { HeroLayoutApi } from "@/features/hero-builder/services";
import type { GalleryImage } from "@/types/media";
import type { HeroDisplayConfig, HeroLayoutState } from "@/features/hero-builder/types";

const DEFAULT_HERO_IMAGE_URL = "/images/hero-campus.jpg";

const Index = () => {
  const [searchParams] = useSearchParams();
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [activeHeroLayout, setActiveHeroLayout] = useState<HeroLayoutState | null>(null);
  const [heroDisplayConfig, setHeroDisplayConfig] = useState<HeroDisplayConfig>({
    useDefaultHeroImage: true,
    defaultHeroImageUrl: DEFAULT_HERO_IMAGE_URL,
  });
  const [heroLoading, setHeroLoading] = useState(true);

  const previewHeroId = useMemo(() => {
    const value = searchParams.get("previewHeroId");
    if (!value) {
      return null;
    }

    const parsedValue = Number(value);
    return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : null;
  }, [searchParams]);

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

  useEffect(() => {
    let isMounted = true;

    const loadHeroDisplay = async () => {
      setHeroLoading(true);

      try {
        const [displayConfig, layout] = await Promise.all([
          HeroLayoutApi.getDisplayConfig().catch(() => ({
            useDefaultHeroImage: true,
            defaultHeroImageUrl: DEFAULT_HERO_IMAGE_URL,
          })),
          previewHeroId ? HeroLayoutApi.getLayout(previewHeroId) : HeroLayoutApi.getActiveLayout(),
        ]);

        if (!isMounted) {
          return;
        }

        setHeroDisplayConfig(displayConfig);
        setActiveHeroLayout(layout);
      } catch {
        if (!isMounted) {
          return;
        }

        setHeroDisplayConfig({
          useDefaultHeroImage: true,
          defaultHeroImageUrl: DEFAULT_HERO_IMAGE_URL,
        });
        setActiveHeroLayout(null);
      } finally {
        if (isMounted) {
          setHeroLoading(false);
        }
      }
    };

    void loadHeroDisplay();

    return () => {
      isMounted = false;
    };
  }, [previewHeroId]);

  const previewImages = useMemo(
    () => galleryImages.map((photo, index) => ({ ...photo, tall: index === 1 || index === 4 })),
    [galleryImages]
  );

  const heroBackgroundImage = heroDisplayConfig.defaultHeroImageUrl || DEFAULT_HERO_IMAGE_URL;
  const isHeroPreviewMode = previewHeroId !== null;
  const shouldRenderCustomHero = Boolean(activeHeroLayout) && (isHeroPreviewMode || !heroDisplayConfig.useDefaultHeroImage);

  const renderDefaultHeroSection = () => (
    <section className="relative flex min-h-screen items-center overflow-hidden">
      <motion.div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${heroBackgroundImage}')` }}
        initial={{ scale: 1.15 }}
        animate={{ scale: 1 }}
        transition={{ duration: 8, ease: "easeOut" }}
      />
      <div className="absolute inset-0 bg-navy/75" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-2 w-2 rounded-full bg-primary/30"
            style={{ left: `${10 + i * 15}%`, top: `${20 + (i % 3) * 25}%` }}
            animate={{ y: [0, -40, 0], opacity: [0.2, 0.8, 0.2] }}
            transition={{ duration: 3 + i * 0.5, repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }}
          />
        ))}
      </div>

      <div className="relative container mx-auto grid items-center gap-12 px-4 pt-16 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <motion.span
            className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/20 px-4 py-2 text-sm font-semibold text-primary-foreground"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2, type: "spring" }}
          >
            Welcome to Universe
          </motion.span>
          <motion.h1
            className="mb-6 font-display text-5xl font-bold leading-tight text-primary-foreground md:text-6xl lg:text-7xl"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
          >
            Empowering Minds,
            <br />
            <span className="text-primary">Building Futures</span>
          </motion.h1>
          <motion.p
            className="mb-8 max-w-xl font-sans text-lg text-primary-foreground/80"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            Your complete university hub - sports, events, gallery, and beyond - all in one place.
          </motion.p>
          <motion.div
            className="flex flex-wrap gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
          >
            <Button variant="hero" size="lg" asChild>
              <Link to="/about">Explore Campus -&gt;</Link>
            </Button>
            <Button variant="heroGhost" size="lg" asChild>
              <Link to="/about">Learn More</Link>
            </Button>
          </motion.div>
        </div>
        <motion.div
          className="grid grid-cols-2 gap-4 lg:col-span-2"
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
  );

  const renderHeroLoadingSection = () => (
    <section className="relative flex min-h-screen items-center overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-2 w-2 rounded-full bg-primary/25"
            style={{ left: `${12 + i * 17}%`, top: `${24 + (i % 3) * 22}%` }}
            animate={{ y: [0, -28, 0], opacity: [0.2, 0.65, 0.2] }}
            transition={{ duration: 2.8 + i * 0.4, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
          />
        ))}
      </div>
      <div className="relative container mx-auto px-4 pt-16">
        <div className="mx-auto h-12 w-56 animate-pulse rounded-xl bg-white/10" />
        <div className="mx-auto mt-4 h-6 w-80 animate-pulse rounded-lg bg-white/10" />
      </div>
    </section>
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {isHeroPreviewMode && (
        <div className="border-b border-primary/15 bg-primary/5">
          <div className="container mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                Preview Mode
              </span>
              <span className="ml-3 text-muted-foreground">
                Admin preview is showing the submitted hero on the full homepage before approval or rejection.
              </span>
            </div>
            <a
              href="/admin/hero-approvals"
              className="font-medium text-primary hover:underline"
            >
              Back to approvals
            </a>
          </div>
        </div>
      )}

      {heroLoading ? renderHeroLoadingSection() : shouldRenderCustomHero && activeHeroLayout ? (
        <PublishedHeroSection layout={activeHeroLayout} />
      ) : (
        renderDefaultHeroSection()
      )}

      <AnnouncementTicker />
      <FeaturedPostersSection />

      <section className="bg-background py-20">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 md:grid-cols-3">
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
                  className="group relative block h-80 overflow-hidden rounded-2xl transition-transform duration-300 hover:-translate-y-2"
                >
                  <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${card.img}')` }} />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-transparent transition-all duration-300 group-hover:from-primary/90 group-hover:via-primary/40" />
                  <div className="relative w-full p-6">
                    <card.icon className="mb-3 h-8 w-8 text-primary-foreground" />
                    <h3 className="mb-1 font-display text-2xl font-bold text-primary-foreground">{card.title}</h3>
                    <p className="text-sm text-primary-foreground/80">{card.desc}</p>
                    <div className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary-foreground transition-all group-hover:gap-3">
                      View {card.title} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <FeaturedEventCard />
      <HomepageUrgentRequestsSection />
      <StudyPlaceBooking />
      <UpcomingEventsSection />

      <section className="bg-background py-20">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <SectionLabel label="Gallery" />
            <SectionHeading>Life at Universe</SectionHeading>
          </div>
          {galleryLoading ? (
            <div className="mx-auto grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={`gallery-skeleton-${index}`}
                  className={`min-h-[180px] rounded-xl bg-surface animate-pulse ${index === 1 || index === 4 ? "row-span-2" : ""}`}
                />
              ))}
            </div>
          ) : galleryError ? (
            <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-5 text-center">
              <p className="text-sm text-muted-foreground">{galleryError}</p>
            </div>
          ) : previewImages.length === 0 ? (
            <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-5 text-center">
              <p className="text-sm text-muted-foreground">No gallery images are available yet.</p>
            </div>
          ) : (
            <div className="mx-auto grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-3">
              {previewImages.map((photo, i) => {
                const isAiImage = photo.tags?.some((tag) => tag.toLowerCase().includes("ai")) || photo.category.toLowerCase().includes("ai");

                return (
                  <motion.div
                    key={photo.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08 }}
                    className={`group relative cursor-pointer overflow-hidden rounded-xl ${photo.tall ? "row-span-2" : ""}`}
                  >
                    <img src={photo.imageURL} alt={photo.title} className="min-h-[180px] h-full w-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 flex items-center justify-center bg-primary/0 px-3 text-center transition-all duration-300 group-hover:bg-primary/70">
                      <span className="text-sm font-semibold text-primary-foreground opacity-0 transition-opacity group-hover:opacity-100">
                        {photo.title}
                      </span>
                    </div>
                    <span className="absolute bottom-2 left-2 rounded-full bg-navy/80 px-2 py-1 text-xs text-navy-foreground">
                      {photo.category}
                    </span>
                    {isAiImage && (
                      <span className="absolute right-2 top-2 rounded-full bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">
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

      <section className="bg-surface py-20">
        <div className="container mx-auto px-4">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <motion.div
              className="relative"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="grid grid-cols-2 gap-4">
                <img src="/images/about-hero.jpg" alt="Campus building" className="h-48 w-full rounded-xl border-2 border-primary/20 object-cover" />
                <img src="/images/gallery-hero.jpg" alt="Library" className="mt-8 h-48 w-full rounded-xl border-2 border-primary/20 object-cover" />
                <img src="/images/hero-campus.jpg" alt="Campus aerial" className="col-span-2 h-48 w-full rounded-xl border-2 border-primary/20 object-cover" />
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
              <p className="mt-4 leading-relaxed text-muted-foreground">
                Universe is more than a platform - it&apos;s your campus, connected. We bring together sports management,
                event coordination, gallery exhibitions, and community engagement into one unified experience.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-4">
                {[
                  { label: "Est.", value: "2020" },
                  { label: "Students", value: "1,200+" },
                  { label: "Faculty", value: "50+" },
                  { label: "Programs", value: "100+" },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-lg bg-card p-4 shadow-card">
                    <div className="font-display text-2xl font-bold text-primary">{stat.value}</div>
                    <div className="text-xs text-muted-foreground">{stat.label}</div>
                  </div>
                ))}
              </div>
              <Link to="/about" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary transition-all hover:gap-3">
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
