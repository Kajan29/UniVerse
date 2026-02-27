import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";

const navLinks = [
  { label: "Home", path: "/" },
  { label: "Sports", path: "/sports" },
  { label: "Gallery", path: "/gallery" },
  { label: "Events", path: "/events" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-navy">
      <div className="container mx-auto flex items-center h-16 px-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <GraduationCap className="h-7 w-7 text-primary" />
          <span className="text-xl font-bold text-navy-foreground font-display">
            <span className="text-primary">U</span>NIVERSE
          </span>
        </Link>

        {/* Desktop Nav - Centered */}
        <div className="hidden lg:flex items-center justify-center flex-1 gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`relative px-4 py-2 text-sm font-semibold text-navy-foreground transition-colors hover:text-primary
                ${location.pathname === link.path ? "text-primary" : ""}
                after:content-[''] after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2
                after:h-0.5 after:bg-primary after:transition-all after:duration-300
                ${location.pathname === link.path ? "after:w-3/4" : "after:w-0 hover:after:w-3/4"}
              `}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Login Button */}
        <div className="hidden lg:flex items-center shrink-0">
          <Button variant="navSolid" size="sm" asChild>
            <Link to="/login">Login</Link>
          </Button>
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden text-navy-foreground p-2 ml-auto"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-navy border-t border-navy-foreground/10 animate-[fade-in_0.2s_ease-out]">
          <div className="flex flex-col p-4 gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={`px-4 py-3 rounded-lg text-sm font-semibold transition-colors
                  ${location.pathname === link.path ? "bg-primary/10 text-primary" : "text-navy-foreground hover:bg-navy-foreground/5"}
                `}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-4 pt-4 border-t border-navy-foreground/10">
              <Button variant="navSolid" size="sm" className="w-full" asChild>
                <Link to="/login">Login</Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
