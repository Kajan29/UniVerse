import { useEffect, useMemo, useState } from 'react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import HeroSection from '@/components/landing/HeroSection';
import { SectionLabel, SectionHeading } from '@/components/landing/SectionComponents';
import { Skeleton } from '@/components/ui/skeleton';
import { mediaGalleryService } from '@/services/mediaGalleryService';
import type { GalleryImage } from '@/types/media';

const Gallery = () => {
  const [activeTab, setActiveTab] = useState('All');
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await mediaGalleryService.list(false);
        setImages(data);
      } catch (err: any) {
        setError(err?.response?.data?.message || err?.message || 'Failed to load gallery.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const categories = useMemo(() => {
    const all = new Set<string>(['All']);
    images.forEach((img) => all.add(img.category));
    return Array.from(all);
  }, [images]);

  const filtered = useMemo(() => {
    if (activeTab === 'All') return images;
    return images.filter((img) => img.category === activeTab);
  }, [activeTab, images]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/gallery-hero.jpg"
        overlayClass="bg-gradient-to-br from-primary/80 via-primary-dark/70 to-navy/80"
        title="Campus Gallery"
        subtitle="Explore moments, memories and media club highlights"
        breadcrumb={{ label: 'Home', current: 'Gallery' }}
      />

      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap gap-2 mb-10 justify-center px-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveTab(cat)}
                className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  activeTab === cat ? 'bg-primary text-primary-foreground' : 'bg-surface text-foreground hover:bg-primary/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4" aria-label="Loading gallery">
              {Array.from({ length: 9 }).map((_, index) => (
                <div key={`gallery-shimmer-${index}`} className="break-inside-avoid rounded-xl border border-border bg-card p-2">
                  <Skeleton className={`w-full rounded-lg ${index % 3 === 0 ? 'h-44' : index % 3 === 1 ? 'h-64' : 'h-52'}`} />
                  <div className="mt-2 space-y-2">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="max-w-2xl mx-auto rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 text-sm text-center">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-14 text-muted-foreground">No images available yet.</div>
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
              {filtered.map((photo) => (
                <div key={photo.id} className="relative group rounded-xl overflow-hidden break-inside-avoid cursor-pointer">
                  <img src={photo.imageURL} alt={photo.title} className="w-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/70 transition-all duration-300 flex flex-col items-center justify-center">
                    <span className="text-primary-foreground font-semibold opacity-0 group-hover:opacity-100 transition-opacity text-sm px-4 text-center">
                      {photo.title}
                    </span>
                  </div>
                  <span className="absolute bottom-2 left-2 bg-navy/80 text-navy-foreground text-xs px-2 py-1 rounded-full">{photo.category}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4 max-w-xl text-center">
          <SectionLabel label="Media Club" />
          <SectionHeading>New uploads are managed by Media Club</SectionHeading>
          <p className="text-muted-foreground mt-2 text-sm">
            Admin and Media Club members can upload and manage images from the Media Dashboard.
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Gallery;
