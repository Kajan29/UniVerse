import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

/* Template → route mapping based on poster categories */
const TEMPLATE_ROUTE_MAP: Record<string, '/events' | '/gallery' | '/sports'> = {
  'Match Announcement': '/sports',
  'Tournament Registration': '/sports',
  'Team Tryouts': '/sports',
  'Victory Celebration': '/sports',
  'Party Invitation': '/events',
  'Festival Poster': '/events',
  'Concert Announcement': '/events',
  'Networking Event': '/events',
  'Study Room Reminders': '/gallery',
  'Venue Availability': '/gallery',
  'Campus Tour Registration': '/gallery',
  'Seminar Invitation': '/events',
  'Workshop Registration': '/events',
  'Guest Lecture': '/events',
  'Research Symposium': '/events',
  'Club Recruitment': '/events',
  'Photography Contest': '/gallery',
  'Charity Drive': '/events',
  'Gaming Tournament': '/events',
  'Cultural Night Invite': '/events',
  'Food Festival Registration': '/events',
  'Art Exhibition': '/gallery',
  'Traditional Dance': '/events',
};

const getPosterRoute = (template: string): '/events' | '/gallery' | '/sports' => {
  return TEMPLATE_ROUTE_MAP[template] || '/events';
};

const getCardMotion = (mode: PublishConfig['animation'], idx: number, blinkDuration: number) => {
  if (mode === 'blink') {
    return {
      animate: {
        opacity: [0.82, 1, 0.9, 1],
        y: [0, -8, -3, 0],
        scale: [0.985, 1.01, 1.005, 1],
      },
      transition: {
        duration: blinkDuration + (idx % 4) * 0.16,
        repeat: Infinity,
        delay: idx * 0.12,
        ease: [0.22, 0.61, 0.36, 1] as [number, number, number, number],
      },
    };
  }

  if (mode === 'scroll') {
    return {
      animate: { y: [0, -5, 0] },
      transition: {
        duration: 6 + (idx % 3),
        repeat: Infinity,
        ease: 'easeInOut' as const,
      },
    };
  }

  return {};
};

interface FeaturedPoster {
  id: number;
  imageUrl: string;
  prompt: string;
  template: string;
  slotIndex: number;
  connectPage?: string | null;
}

interface PublishConfig {
  animation: 'scroll' | 'blink' | 'static';
  speed: number;
  slotCount: number;
}

const FeaturedPostersSection: React.FC = () => {
  const [posters, setPosters] = useState<FeaturedPoster[]>([]);
  const [config, setConfig] = useState<PublishConfig>({
    animation: 'scroll',
    speed: 5,
    slotCount: 3
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // 1. Fetch settings (may 404 if backend not running)
      try {
        const setRes = await fetch('/api/public/publish-settings');
        if (setRes.ok) {
          const setData = await setRes.json();
          if (setData.data) setConfig(setData.data);
        }
      } catch { /* settings endpoint unavailable, use defaults */ }

      // 2. Fetch posters
      try {
        const response = await fetch('/api/public/featured-posters');
        if (response.ok) {
          const result = await response.json();
          setPosters(result.data || []);
        }
      } catch { /* posters endpoint unavailable */ }
    } catch (error) {
      console.error('Failed to fetch featured data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!loading && posters.length === 0) return null;

  // Smoother speed curve for premium motion
  const scrollDuration = Math.max(12, 48 - (config.speed * 2.8));
  const blinkDuration = Math.max(2.1, 3.6 - (config.speed * 0.18));

  const renderPosterCard = (poster: FeaturedPoster, idx: number) => (
    <motion.div
      key={`${poster.id}-${idx}`}
      className="relative flex-shrink-0 w-[240px] sm:w-[260px] lg:w-[270px] cursor-pointer"
      onClick={() => navigate((poster.connectPage as '/events' | '/gallery' | '/sports') || getPosterRoute(poster.template))}
      whileHover={{ y: -8, scale: 1.015 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      {...getCardMotion(config.animation, idx, blinkDuration)}
    >
      {/* Visual Holder / Frame */}
      <div className="relative aspect-[3/4.2] rounded-[48px] overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.12)] border border-white/20 ring-1 ring-slate-900/5 transition-transform duration-500 group hover:scale-[1.02]">
        <div className="absolute inset-0 z-10 pointer-events-none border-[12px] border-white/10 rounded-[48px] shadow-inner" />
        <img 
          src={poster.imageUrl} 
          alt={poster.template}
          className="w-full h-full object-contain bg-slate-100/80 p-2 transition-transform duration-500" 
        />
      </div>
    </motion.div>
  );

  return (
    <section className="py-24 relative overflow-hidden bg-[#fafafa]">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/2" />

      <div className="container mx-auto px-4 relative">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <div className="max-w-2xl">
            <motion.div 
               initial={{ opacity: 0, x: -20 }}
               whileInView={{ opacity: 1, x: 0 }}
               viewport={{ once: true }}
               className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 text-indigo-600 rounded-full text-xs font-black uppercase tracking-[0.2em] border border-indigo-500/10 mb-4"
            >
              <Sparkles className="w-3.5 h-3.5" /> Featured Spotlights
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-[1.1]"
            >
              Latest Campus <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 italic">Announcements</span>
            </motion.h2>
          </div>
          
          <Link to="/gallery" className="group flex items-center gap-2 text-sm font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-all">
            Explore Archives <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Dynamic Animation Area */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
             {Array.from({ length: 3 }).map((_, i) => (
               <div key={i} className="aspect-[3/4.2] rounded-[40px] bg-slate-100 animate-pulse shadow-inner" />
             ))}
          </div>
        ) : (
          <div className={`relative ${config.animation === 'scroll' ? 'overflow-hidden' : ''}`}>
            {config.animation === 'scroll' ? (
              /* INFINITE HORIZONTAL SCROLL (CHAIN) */
              <div className="w-full flex relative">
                <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-24 bg-gradient-to-r from-[#fafafa] to-transparent" />
                <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-24 bg-gradient-to-l from-[#fafafa] to-transparent" />
                <motion.div 
                  className="flex gap-12"
                  animate={{ x: ["0%", "-50%"] }}
                  transition={{ 
                    duration: scrollDuration, 
                    repeat: Infinity, 
                    ease: [0.4, 0, 0.2, 1]
                  }}
                  style={{ width: "fit-content" }}
                >
                  {/* Repeated posters to create seamless loop */}
                  {[...posters, ...posters].map((poster, i) => renderPosterCard(poster, i))}
                </motion.div>
              </div>
            ) : config.animation === 'blink' ? (
              /* PULSE SHOWCASE (same layout feel as chain scroll) */
              <div className="w-full relative py-4 overflow-x-auto">
                <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-16 bg-gradient-to-r from-[#fafafa] to-transparent" />
                <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-16 bg-gradient-to-l from-[#fafafa] to-transparent" />
                <div className="w-max min-w-full mx-auto flex justify-center gap-12 px-4">
                  {posters.map((poster, i) => renderPosterCard(poster, i))}
                </div>
              </div>
            ) : (
              /* STATIC GRID */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-12 justify-items-center">
                 {posters.map((poster, i) => (
                   <motion.div 
                     key={poster.id}
                     initial={{ opacity: 0, y: 30 }}
                     whileInView={{ opacity: 1, y: 0 }}
                     viewport={{ once: true }}
                     transition={{ delay: i * 0.1 }}
                   >
                     {renderPosterCard(poster, i)}
                   </motion.div>
                 ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedPostersSection;
