import { Link } from "react-router-dom";
import { cn } from "../../utils/cn";

interface BrandLogoProps {
  to?: string;
  showText?: boolean;
  showTagline?: boolean;
  className?: string;
  imageClassName?: string;
  textClassName?: string;
  taglineClassName?: string;
  compact?: boolean;
}

export const BrandLogo = ({
  to,
  showText = true,
  showTagline = false,
  className,
  imageClassName,
  textClassName,
  taglineClassName,
  compact = false,
}: BrandLogoProps) => {
  const wrapperClassName = cn(
    "flex items-center gap-4",
    compact && "gap-3",
    to && "transition-opacity hover:opacity-90",
    className
  );

  const logoImage = (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden flex-shrink-0",
        compact ? "h-16 w-16" : "h-20 w-20",
        imageClassName
      )}
    >
      <img
        src="/images/logo-transparent.png"
        alt="UniVerse logo"
        className="h-full w-full object-contain origin-center scale-[1.8] drop-shadow-[0_8px_18px_rgba(0,0,0,0.2)]"
      />
    </div>
  );

  const textBlock = showText ? (
    <div className="flex flex-col leading-none">
      <span
        className={cn(
          "font-extrabold tracking-tight text-white",
          compact ? "text-xl" : "text-2xl",
          textClassName
        )}
      >
        UniVerse
      </span>
      {showTagline && (
        <span
          className={cn(
            "mt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60",
            taglineClassName
          )}
        >
          Management System
        </span>
      )}
    </div>
  ) : null;

  if (to) {
    return (
      <Link to={to} className={wrapperClassName}>
        {logoImage}
        {textBlock}
      </Link>
    );
  }

  return (
    <div className={wrapperClassName}>
      {logoImage}
      {textBlock}
    </div>
  );
};

export default BrandLogo;
