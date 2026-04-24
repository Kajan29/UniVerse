import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

interface HeroSectionProps {
  backgroundImage: string;
  overlayClass?: string;
  title: ReactNode;
  subtitle: string;
  breadcrumb?: { label: string; current: string };
  badge?: ReactNode;
  children?: ReactNode;
  minHeight?: string;
}

const HeroSection = ({
  backgroundImage,
  overlayClass = "bg-navy/80",
  title,
  subtitle,
  breadcrumb,
  badge,
  children,
  minHeight = "min-h-[55vh]",
}: HeroSectionProps) => {
  const heroDisplayFont = '"Playfair Display", Georgia, serif';

  return (
    <section className={`relative ${minHeight} flex items-center overflow-hidden`}>
      <motion.img
        className="absolute inset-0 h-full w-full object-cover object-center"
        src={backgroundImage}
        alt="Hero background"
        draggable={false}
        style={{ objectPosition: "center 30%" }}
        initial={{ scale: 1.15, y: 10, opacity: 0.85 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ duration: 10, ease: "easeOut" }}
      />
      <div className={`absolute inset-0 ${overlayClass}`} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.12),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(255,255,255,0.08),_transparent_32%)]" />

      {/* Animated floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-primary/20 rounded-full"
            style={{
              left: `${15 + i * 18}%`,
              top: `${20 + (i % 3) * 25}%`,
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0.3, 0.7, 0.3],
            }}
            transition={{
              duration: 3 + i * 0.5,
              repeat: Infinity,
              delay: i * 0.4,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      <div className="relative container mx-auto px-4 pt-20">
        {breadcrumb && (
          <motion.div
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm text-primary-foreground/80 backdrop-blur-md"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Link to="/" className="font-medium tracking-wide hover:text-primary-foreground transition-colors">Home</Link>
            <span className="text-primary-foreground/40">/</span>
            <span className="font-semibold text-primary-foreground">{breadcrumb.current}</span>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/20 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-primary-foreground/90 backdrop-blur-md">
            Presentation Preview
          </div>
          <h1 className="mb-4 font-display text-4xl font-bold leading-tight text-primary-foreground md:text-5xl lg:text-6xl">
            <span style={{ fontFamily: heroDisplayFont }}>{title}</span>
          </h1>
        </motion.div>

        <motion.p
          className="max-w-xl text-lg leading-8 text-primary-foreground/85 md:text-xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: "easeOut" }}
        >
          {subtitle}
        </motion.p>

        {badge && (
          <motion.div
            className="mt-4"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.6, type: "spring" }}
          >
            {badge}
          </motion.div>
        )}

        {children && (
          <motion.div
            className="mt-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
