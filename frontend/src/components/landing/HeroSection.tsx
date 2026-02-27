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
  return (
    <section className={`relative ${minHeight} flex items-center overflow-hidden`}>
      {/* Animated background with slow zoom */}
      <motion.div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${backgroundImage}')` }}
        initial={{ scale: 1.15 }}
        animate={{ scale: 1 }}
        transition={{ duration: 8, ease: "easeOut" }}
      />
      <div className={`absolute inset-0 ${overlayClass}`} />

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
            className="text-sm text-primary-foreground/60 mb-4 font-sans"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Link to="/" className="hover:text-primary-foreground transition-colors">Home</Link>
            {" > "}
            <span className="text-primary-foreground">{breadcrumb.current}</span>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
        >
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display text-primary-foreground mb-4">
            {title}
          </h1>
        </motion.div>

        <motion.p
          className="text-lg text-primary-foreground/80 max-w-xl"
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
