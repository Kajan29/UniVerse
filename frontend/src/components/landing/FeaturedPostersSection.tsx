import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface FeaturedPoster {
  id: number;
  imageUrl: string;
  prompt: string;
  template: string;
  slotIndex: number;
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

  // Calculate animation duration based on speed level (1 to 10)
  // Level 1: 30s, Level 10: 5s
  const scrollDuration = 35 - (config.speed * 3);
  const blinkDuration = 2.5 - (config.speed * 0.2);

  const renderPosterCard = (poster: FeaturedPoster, idx: number) => (
    <motion.div
      key={`${poster.id}-${idx}`}
      className="relative flex-shrink-0 w-[280px] sm:w-[320px] lg:w-[360px]"
      {...(config.animation === 'blink' ? {
        animate: { opacity: [1, 0.4, 1], scale: [1, 0.98, 1] },
        transition: { duration: blinkDuration, repeat: Infinity, delay: idx * 0.2, ease: "easeInOut" }
      } : {})}
    >
      {/* Visual Holder / Frame */}
      <div className="relative aspect-[3/4.2] rounded-[48px] overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.12)] border border-white/20 ring-1 ring-slate-900/5 transition-transform duration-500 group">
        <div className="absolute inset-0 z-10 pointer-events-none border-[12px] border-white/10 rounded-[48px] shadow-inner" />
        <img 
          src={poster.imageUrl} 
          alt={poster.template}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent p-8 md:p-10 pt-20">
          <div className="flex items-center gap-3 mb-3">
             <span className="px-3 py-1 bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest rounded-lg shadow-lg">
               {poster.template}
             </span>
          </div>
          <p className="text-white text-lg font-extrabold leading-snug line-clamp-2 italic drop-shadow-md">
            \"{poster.prompt}\"
          </p>
        </div>
      </div>
      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-4/5 h-12 bg-indigo-500/10 blur-3xl rounded-full -z-10" />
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
          <div className="relative overflow-hidden">
            {config.animation === 'scroll' ? (
              /* INFINITE HORIZONTAL SCROLL (CHAIN) */
              <div className="w-full flex">
                <motion.div 
                  className="flex gap-12"
                  animate={{ x: ["0%", "-50%"] }}
                  transition={{ 
                    duration: scrollDuration, 
                    repeat: Infinity, 
                    ease: "linear" 
                  }}
                  style={{ width: "fit-content" }}
                >
                  {/* Repeated posters to create seamless loop */}
                  {[...posters, ...posters].map((poster, i) => renderPosterCard(poster, i))}
                </motion.div>
              </div>
            ) : config.animation === 'blink' ? (
              /* BLINKING GRID */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-12 justify-items-center">
                 {posters.map((poster, i) => renderPosterCard(poster, i))}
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
