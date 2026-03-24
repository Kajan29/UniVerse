import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";

const FeaturedEventCard = () => {
  return (
    <section className="py-14 bg-surface">
      <div className="container mx-auto px-4">
        <motion.article
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="relative overflow-hidden rounded-[28px] border border-primary/20 bg-card shadow-card"
        >
          <div className="grid lg:grid-cols-2">
            <div className="relative p-7 md:p-10 lg:p-12">
              <div className="absolute inset-y-0 left-0 w-1 bg-primary" />

              <span className="inline-flex items-center rounded-full bg-success/15 px-4 py-1.5 text-sm font-semibold text-success">
                Registrations Open
              </span>

              <h2 className="mt-6 text-3xl md:text-4xl font-bold font-display text-foreground leading-tight">
                Innovation Sprint 2026
              </h2>

              <p className="mt-4 text-muted-foreground max-w-xl text-base md:text-lg leading-relaxed">
                A 24-hour innovation challenge where students solve real campus problems with mentor guidance.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-muted-foreground">
                <div className="inline-flex items-center gap-2 text-base">
                  <CalendarDays className="h-5 w-5" />
                  <span>Sunday, April 5, 2026</span>
                </div>
                <div className="inline-flex items-center gap-2 text-base">
                  <MapPin className="h-5 w-5" />
                  <span>Innovation Hub - Hall A</span>
                </div>
              </div>

              <div className="mt-8 grid max-w-sm grid-cols-3 gap-3 text-center">
                {[
                  { value: "11", label: "Days" },
                  { value: "18", label: "Hours" },
                  { value: "23", label: "Mins" },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-border bg-background px-3 py-2.5">
                    <div className="text-3xl font-bold font-display text-primary leading-none">{item.value}</div>
                    <div className="mt-1 text-sm text-muted-foreground">{item.label}</div>
                  </div>
                ))}
              </div>

              <Link
                to="/events"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Register Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="relative min-h-[280px] md:min-h-[420px]">
              <img
                src="/images/events-hero.jpg"
                alt="Students collaborating during Innovation Sprint"
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-black/5 to-transparent" />
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  );
};

export default FeaturedEventCard;
