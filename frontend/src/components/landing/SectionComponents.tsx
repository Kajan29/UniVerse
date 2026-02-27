import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

interface SectionLabelProps {
  label: string;
}

export const SectionLabel = ({ label }: SectionLabelProps) => (
  <span className="inline-block bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider px-4 py-1.5 rounded-full mb-4">
    {label}
  </span>
);

interface SectionHeadingProps {
  children: React.ReactNode;
  className?: string;
}

export const SectionHeading = ({ children, className = "" }: SectionHeadingProps) => (
  <h2 className={`text-3xl md:text-4xl font-bold font-display text-foreground ${className}`}>
    {children}
  </h2>
);

interface ViewAllButtonProps {
  to: string;
  label?: string;
}

export const ViewAllButton = ({ to, label = "View All" }: ViewAllButtonProps) => (
  <Link
    to={to}
    className="inline-flex items-center gap-2 border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground px-6 py-2.5 rounded-full font-semibold text-sm transition-all"
  >
    {label} <ArrowRight className="h-4 w-4" />
  </Link>
);
