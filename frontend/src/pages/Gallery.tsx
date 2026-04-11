import { useEffect, useMemo, useState } from 'react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import HeroSection from '@/components/landing/HeroSection';
import { SectionLabel, SectionHeading } from '@/components/landing/SectionComponents';
import { Skeleton } from '@/components/ui/skeleton';
import { mediaGalleryService } from '@/services/mediaGalleryService';
import { mediaMemberService } from '@/services/mediaMemberService';
import { useAuth } from '@/context/AuthContext';
import type { GalleryImage } from '@/types/media';
import { Camera, Users, CheckCircle, Clock, Loader2 } from 'lucide-react';

const Gallery = () => {
  const [activeTab, setActiveTab] = useState('All');
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Join request state
  const { user } = useAuth();
  const [isMember, setIsMember] = useState(false);
  const [hasPending, setHasPending] = useState(false);
  const [joinReason, setJoinReason] = useState('');
  const [joinSubmitting, setJoinSubmitting] = useState(false);
  const [joinMessage, setJoinMessage] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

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

  // Check membership status
  useEffect(() => {
    if (!user) return;
    const checkStatus = async () => {
      try {
        const status = await mediaMemberService.getMembershipStatus();
        setIsMember(status.isMember);
        setHasPending(status.hasPendingRequest);
      } catch {
        // Not logged in or error — don't show join section
      }
    };
    checkStatus();
  }, [user]);

  const handleJoinRequest = async () => {
    setJoinSubmitting(true);
    setJoinError(null);
    setJoinMessage(null);
    try {
      const result = await mediaMemberService.requestToJoin(joinReason);
      setJoinMessage(result.message);
      setHasPending(true);
      setJoinReason('');
    } catch (err: any) {
      setJoinError(err?.response?.data?.message || err?.message || 'Failed to submit request.');
    } finally {
      setJoinSubmitting(false);
    }
  };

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
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <SectionLabel label="Media Club" />
          <SectionHeading>Join the Media Club</SectionHeading>
          <p className="text-muted-foreground mt-2 text-sm mb-8">
            Be part of the team that captures and shares university moments. Media Club members can upload images, create AI posters, and manage the gallery.
          </p>

          {!user ? (
            <div className="bg-card border border-border rounded-xl p-6">
              <Camera className="w-10 h-10 text-primary mx-auto mb-3" />
              <p className="text-foreground font-medium">Sign in to join</p>
              <p className="text-muted-foreground text-sm mt-1">Log in to your account to request joining the Media Club.</p>
            </div>
          ) : isMember ? (
            <div className="bg-green-50 border border-green-200 rounded-xl p-6">
              <CheckCircle className="w-10 h-10 text-green-600 mx-auto mb-3" />
              <p className="text-green-800 font-medium">You're a Media Club Member!</p>
              <p className="text-green-600 text-sm mt-1">You have access to the Media Dashboard to upload and manage content.</p>
            </div>
          ) : hasPending ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
              <Clock className="w-10 h-10 text-amber-600 mx-auto mb-3" />
              <p className="text-amber-800 font-medium">Request Pending</p>
              <p className="text-amber-600 text-sm mt-1">Your request to join the Media Club is being reviewed by the club leaders. You'll be notified once it's approved.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-center gap-3 mb-2">
                <Users className="w-8 h-8 text-primary" />
                <span className="text-foreground font-semibold text-lg">Request to Join</span>
              </div>
              <p className="text-muted-foreground text-sm">
                Tell us why you'd like to join the Media Club. Your request will be reviewed by the club leadership.
              </p>
              <textarea
                value={joinReason}
                onChange={(e) => setJoinReason(e.target.value)}
                placeholder="I'm interested in photography and would love to help capture campus events..."
                rows={3}
                maxLength={400}
                className="w-full border border-border rounded-lg px-4 py-3 bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary text-sm resize-none"
              />
              {joinError && <p className="text-red-600 text-sm">{joinError}</p>}
              {joinMessage && <p className="text-green-600 text-sm">{joinMessage}</p>}
              <button
                onClick={handleJoinRequest}
                disabled={joinSubmitting || !joinReason.trim()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                {joinSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                  </>
                ) : (
                  <>
                    <Users className="w-4 h-4" /> Submit Join Request
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Gallery;
