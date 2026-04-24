import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, CalendarDays, Image as ImageIcon, Play, Sparkles } from "lucide-react";
import type {
  ButtonProperties,
  CanvasElement,
  HeroLayoutState,
  TextProperties,
} from "@/features/hero-builder/types";

interface PublishedHeroSectionProps {
  layout: HeroLayoutState;
}

const iconMap = {
  "arrow-right": ArrowRight,
  play: Play,
  calendar: CalendarDays,
  image: ImageIcon,
  sparkles: Sparkles,
};

const VALID_ANIMATIONS = new Set(["none", "fade", "slide-left", "slide-right", "slide-up", "slide-down", "scale"]);

const normalizeAnimation = (value: unknown) =>
  typeof value === "string" && VALID_ANIMATIONS.has(value) ? value : "none";

const normalizeAnimationDurationMs = (value: unknown) => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(parsed, 300) : 500;
};

const getAnimationProps = (animation: string) => {
  switch (animation) {
    case "fade":
      return { initial: { opacity: 0 }, animate: { opacity: 1 } };
    case "slide-left":
      return { initial: { opacity: 0, x: -50 }, animate: { opacity: 1, x: 0 } };
    case "slide-right":
      return { initial: { opacity: 0, x: 50 }, animate: { opacity: 1, x: 0 } };
    case "slide-up":
      return { initial: { opacity: 0, y: 40 }, animate: { opacity: 1, y: 0 } };
    case "slide-down":
      return { initial: { opacity: 0, y: -40 }, animate: { opacity: 1, y: 0 } };
    case "scale":
      return { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 } };
    default:
      return { initial: { opacity: 1 }, animate: { opacity: 1 } };
  }
};

const isExternalUrl = (value: string) => /^https?:\/\//i.test(value);

const getDisplayFontFamily = (fontFamily: string) => {
  if (!fontFamily || fontFamily === "Arial") {
    return '"Playfair Display", Georgia, serif';
  }

  return fontFamily;
};

const PublishedHeroSection = ({ layout }: PublishedHeroSectionProps) => {
  const [hoveredButtonId, setHoveredButtonId] = useState<string | null>(null);
  const sortedElements = useMemo(
    () => [...layout.elements].sort((a, b) => a.zIndex - b.zIndex),
    [layout.elements]
  );
  const imageElementCount = useMemo(
    () => sortedElements.filter((element) => element.type === "image").length,
    [sortedElements]
  );
  const heroContentHeight = "calc(100vh - 4rem)";

  return (
    <section className="relative min-h-[calc(100vh-4rem)] overflow-hidden" style={{ backgroundColor: layout.backgroundColor }}>
      {layout.backgroundImage && (
        <motion.img
          className="absolute inset-0 h-full w-full object-cover object-center"
          src={layout.backgroundImage}
          alt="Hero background"
          draggable={false}
          style={{ objectPosition: "center 30%" }}
          initial={{ scale: 1.18, y: 12, opacity: 0.85 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ duration: 12, ease: "easeOut" }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-br from-navy/80 via-navy/40 to-navy/65" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.12),_transparent_35%),radial-gradient(circle_at_bottom_right,_rgba(255,255,255,0.1),_transparent_30%)]" />

      <div
        className="relative w-full overflow-hidden"
        style={{ minHeight: heroContentHeight }}
      >
        <div
          className="relative h-full w-full overflow-hidden"
          style={{ minHeight: heroContentHeight }}
        >
          {sortedElements.map((element) => {
            const baseStyle = {
              left: `${(element.x / layout.canvasWidth) * 100}%`,
              top: `${(element.y / layout.canvasHeight) * 100}%`,
              width: `${(element.width / layout.canvasWidth) * 100}%`,
              height: `${(element.height / layout.canvasHeight) * 100}%`,
              opacity: element.opacity,
              transform: `rotate(${element.rotation}deg)`,
              zIndex: element.zIndex,
            } as const;

            const animation = normalizeAnimation(element.animation);
            const motionProps = getAnimationProps(animation);
            const animationDurationSeconds = normalizeAnimationDurationMs(element.animationDuration) / 1000;

            if (element.type === "text") {
              const props = element.properties as TextProperties;
              const displayFontFamily = getDisplayFontFamily(props.fontFamily);
              return (
                <motion.div
                  key={element.id}
                  className="absolute"
                  style={baseStyle}
                  initial={motionProps.initial}
                  animate={motionProps.animate}
                  transition={{ duration: animationDurationSeconds, ease: "easeOut" }}
                >
                  <div
                    className="h-full whitespace-pre-wrap break-words drop-shadow-[0_10px_30px_rgba(15,23,42,0.35)]"
                    style={{
                      color: props.color,
                      fontFamily: displayFontFamily,
                      fontSize: `clamp(1rem, ${(props.fontSize / 14) * 1.05}vw, ${Math.max(props.fontSize + 2, 18)}px)`,
                      fontWeight: props.fontWeight === "bold" ? 800 : 500,
                      textAlign: props.align,
                      lineHeight: Math.max(props.lineHeight, 1.1),
                      letterSpacing: `${(props.letterSpacing ?? 0) + (props.fontWeight === "bold" ? 0.6 : 0.2)}px`,
                      textShadow: `${props.shadowOffsetX ?? 0}px ${props.shadowOffsetY ?? 0}px ${Math.max(props.shadowBlur ?? 0, 10)}px ${props.shadowColor ?? "#000000"}`,
                      textTransform: props.fontWeight === "bold" ? "uppercase" : "none",
                      textRendering: "geometricPrecision",
                    }}
                  >
                    {props.content}
                  </div>
                </motion.div>
              );
            }

            if (element.type === "image") {
              const props = element.properties as { src: string; opacity: number; cornerRadius: number; objectFit: string };
              const shouldStretchAsBackground = !layout.backgroundImage && imageElementCount === 1;

              return (
                <motion.div
                  key={element.id}
                  className="absolute overflow-hidden"
                  style={{
                    ...(shouldStretchAsBackground
                      ? {
                          left: 0,
                          top: 0,
                          width: "100%",
                          height: "100%",
                          opacity: element.opacity,
                          transform: `rotate(${element.rotation}deg)`,
                          zIndex: element.zIndex,
                        }
                      : baseStyle),
                    borderRadius: `${props.cornerRadius}px`,
                  }}
                  initial={motionProps.initial}
                  animate={motionProps.animate}
                  transition={{ duration: animationDurationSeconds, ease: "easeOut" }}
                >
                  {props.src && (
                    <img
                      src={props.src}
                      alt={element.name}
                      className="h-full w-full"
                      style={{
                        objectFit: (shouldStretchAsBackground ? "cover" : props.objectFit) as "cover" | "contain" | "fill",
                        opacity: props.opacity,
                      }}
                    />
                  )}
                </motion.div>
              );
            }

            const props = element.properties as ButtonProperties;
            const Icon = props.icon !== "none" ? iconMap[props.icon] : null;
            const isHovered = hoveredButtonId === element.id;
            const content = (
              <motion.span
                className="absolute flex items-center justify-center"
                style={baseStyle}
                initial={motionProps.initial}
                animate={motionProps.animate}
                transition={{ duration: animationDurationSeconds, ease: "easeOut" }}
              >
                <span
                  className="inline-flex h-full w-full items-center justify-center gap-2 transition-all duration-300"
                  style={{
                    fontSize: `clamp(0.9rem, ${(props.fontSize / 14) * 0.85}vw, ${props.fontSize}px)`,
                    fontFamily: getDisplayFontFamily(props.fontFamily),
                    fontWeight: props.fontWeight === "bold" ? 800 : 600,
                    color: isHovered ? (props.hoverTextColor || props.textColor) : props.textColor,
                    backgroundColor: isHovered ? (props.hoverBackgroundColor || props.backgroundColor) : props.backgroundColor,
                    borderRadius: `${props.borderRadius}px`,
                    border: `${props.borderWidth}px solid ${isHovered ? (props.hoverBorderColor || props.borderColor) : props.borderColor}`,
                    boxShadow: (props.shadowBlur ?? 0) > 0 ? `0 12px ${(props.shadowBlur ?? 0) * 2}px ${props.shadowColor || "#1E3A8A"}` : undefined,
                    transform: isHovered ? "translateY(-3px) scale(1.03)" : "translateY(0) scale(1)",
                    letterSpacing: "0.04em",
                  }}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {props.label}
                </span>
              </motion.span>
            );

            const sharedProps = {
              onMouseEnter: () => setHoveredButtonId(element.id),
              onMouseLeave: () => setHoveredButtonId(null),
            };

            if (isExternalUrl(props.linkUrl)) {
              return (
                <a
                  key={element.id}
                  href={props.linkUrl}
                  target={props.openInNewTab ? "_blank" : "_self"}
                  rel={props.openInNewTab ? "noreferrer" : undefined}
                  className="block"
                  {...sharedProps}
                >
                  {content}
                </a>
              );
            }

            return (
              <Link
                key={element.id}
                to={props.linkUrl || "/"}
                className="block"
                {...sharedProps}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </div>

      <motion.div
        className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/20 bg-white/10 px-3 py-2 backdrop-blur-md"
        animate={{ y: [0, 8, 0], opacity: [0.75, 1, 0.75] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      >
        <ArrowDown className="h-5 w-5 text-white" />
      </motion.div>
    </section>
  );
};

export default PublishedHeroSection;
