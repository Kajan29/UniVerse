import { Link } from "react-router-dom";
import { GraduationCap, Facebook, Instagram, Linkedin, Youtube } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Col 1: Logo */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <GraduationCap className="h-7 w-7 text-primary" />
              <span className="text-xl font-bold font-display">
                <span className="text-primary">U</span>NIVERSE
              </span>
            </div>
            <p className="text-navy-foreground/70 text-sm leading-relaxed">
              Empowering Minds, Building Futures. Your complete university management platform for sports, events, gallery, and beyond.
            </p>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="font-semibold text-base mb-4 font-sans">Quick Links</h4>
            <div className="flex flex-col gap-2">
              {["Home", "Sports", "Gallery", "Events", "About", "Contact"].map((link) => (
                <Link
                  key={link}
                  to={link === "Home" ? "/" : `/${link.toLowerCase()}`}
                  className="text-sm text-navy-foreground/70 hover:text-primary transition-colors"
                >
                  {link}
                </Link>
              ))}
            </div>
          </div>

          {/* Col 3: Connect */}
          <div>
            <h4 className="font-semibold text-base mb-4 font-sans">Connect</h4>
            <div className="flex flex-col gap-2 text-sm text-navy-foreground/70">
              <p>📧 info@universe.edu</p>
              <p>📞 +94 11 754 4801</p>
              <p>📍 New Kandy Road, Malabe, Sri Lanka</p>
            </div>
          </div>

          {/* Col 4: Social */}
          <div>
            <h4 className="font-semibold text-base mb-4 font-sans">Social</h4>
            <div className="flex gap-3">
              {[Facebook, Instagram, Linkedin, Youtube].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-10 h-10 rounded-full bg-navy-foreground/10 flex items-center justify-center hover:bg-primary transition-colors"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom strip */}
      <div className="bg-primary py-3">
        <div className="container mx-auto px-4 text-center text-sm font-medium text-primary-foreground">
          © 2026 Universe University Management Platform. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
