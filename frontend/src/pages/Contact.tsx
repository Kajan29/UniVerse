import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Headphones,
  LifeBuoy,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Clock,
  MessageCircle,
  Send,
  Zap,
} from "lucide-react";
import { motion } from "framer-motion";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { supportTicketService } from "@/services/supportTicketService";
import {
  supportTicketCategoryOptions,
  supportTicketPriorityOptions,
  type SupportTicketCategory,
  type SupportTicketPriority,
} from "@/types/supportTicket";

const MIN_DESCRIPTION_LENGTH = 10;

const faqs = [
  { q: "How do I track the progress of my issue?", a: "If you are signed in, every ticket you submit is available in My Tickets. You can monitor status changes, assigned admin responses, and final resolution notes there." },
  { q: "What should I include in a support ticket?", a: "Share the page or feature involved, any booking or event reference, what happened, when it started, and the exact outcome you need. Clear details help admins resolve issues faster." },
  { q: "Can I raise tickets for account access issues?", a: "Yes. Choose the Account Access category for login problems, password issues, or permission-related requests so the admin team can route it correctly." },
  { q: "Will I be informed when the issue is resolved?", a: "Yes. The admin team can update the ticket with a response and resolution summary, and the system can notify you by email when your case changes." },
  { q: "Can guests use the support page?", a: "Yes. Guests can submit a ticket from the contact page with their name and email. Signed-in users also get a personal ticket dashboard for tracking progress." },
];

const Contact = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    subject: "",
    category: "technical-support" as SupportTicketCategory,
    priority: "medium" as SupportTicketPriority,
    description: "",
  });

  useEffect(() => {
    if (!user) return;

    setForm((prev) => ({
      ...prev,
      name: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
      phoneNumber: user.phoneNumber || prev.phoneNumber,
    }));
  }, [user]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedSubject = form.subject.trim();
    const trimmedDescription = form.description.trim();

    if (!trimmedName) {
      setError("Please provide your name.");
      return;
    }

    if (!trimmedEmail) {
      setError("Please provide your email address.");
      return;
    }

    if (trimmedDescription.length < MIN_DESCRIPTION_LENGTH) {
      setError(`Description must be at least ${MIN_DESCRIPTION_LENGTH} characters long.`);
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const payload = {
        name: trimmedName,
        email: trimmedEmail,
        phoneNumber: form.phoneNumber.trim() || undefined,
        subject: trimmedSubject,
        category: form.category,
        priority: form.priority,
        description: trimmedDescription,
        source: "contact-page",
      };

      const created = await supportTicketService.createTicket(payload);

      setSuccess(`Ticket ${created.ticketCode} has been sent to the admin support queue. We will keep you updated as it moves toward resolution.`);
      setForm((prev) => ({
        ...prev,
        phoneNumber: isAuthenticated ? prev.phoneNumber : "",
        subject: "",
        category: "technical-support",
        priority: "medium",
        description: "",
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const trackingLink = isAuthenticated ? (isAdmin() ? "/admin/dashboard" : "/my-tickets") : "/login";
  const trackingLabel = isAuthenticated ? (isAdmin() ? "Open Admin Dashboard" : "Track My Tickets") : "Login to Track";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/about-hero.jpg"
        title={<>Get in <span className="text-primary">Touch</span></>}
        subtitle="We're here to help. Submit a support ticket and track your issue from start to resolution."
        breadcrumb={{ label: "Home", current: "Contact & Support" }}
      >
        <div className="flex flex-wrap gap-3 mt-6">
          <Button size="lg" asChild>
            <a href="#support-form" className="inline-flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Submit a Ticket
            </a>
          </Button>
          <Button variant="heroGhost" size="lg" asChild>
            <Link to={trackingLink} className="inline-flex items-center gap-2">
              {trackingLabel} <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </HeroSection>

      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="grid gap-6 md:grid-cols-3 mb-12">
            {[
              {
                icon: Zap,
                title: "Fast Response",
                text: "Most tickets get admin attention within 24 hours.",
                color: "text-amber-500"
              },
              {
                icon: ShieldCheck,
                title: "Tracked Updates",
                text: "Monitor progress and receive clear resolution notes.",
                color: "text-emerald-500"
              },
              {
                icon: Headphones,
                title: "Dedicated Support",
                text: "Our admin team is ready to resolve your issues.",
                color: "text-blue-500"
              },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                className="bg-card rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-all hover:-translate-y-1"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className={`w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 ${item.color}`}>
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-foreground text-lg mb-2 font-sans">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-surface" id="support-form">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <SectionLabel label="Support Ticketing" />
            <SectionHeading>How can we help you today?</SectionHeading>
            <p className="text-muted-foreground mt-3 max-w-2xl mx-auto">
              Submit your issue and our admin team will review, assign, and resolve it with professional tracking.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1fr,1.2fr]">
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="bg-gradient-to-br from-primary via-primary/90 to-primary/80 rounded-2xl p-8 text-primary-foreground shadow-card">
                <LifeBuoy className="h-12 w-12 mb-4 opacity-90" />
                <h3 className="text-2xl font-bold font-display mb-3">Support Process</h3>
                <p className="text-primary-foreground/85 text-sm mb-6 leading-relaxed">
                  From issue report to admin resolution, we’ve got you covered every step of the way.
                </p>
                <div className="space-y-4">
                  {[
                    { step: "01", title: "Submit Ticket", text: "Describe your issue with category and priority" },
                    { step: "02", title: "Admin Review", text: "Team receives and assigns ticket ownership" },
                    { step: "03", title: "Resolve & Update", text: "Get a clear response with final outcome" },
                  ].map((item) => (
                    <div key={item.step} className="flex gap-4 p-4 rounded-xl bg-primary-foreground/10 backdrop-blur">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-foreground/20 text-sm font-bold text-primary-foreground flex-shrink-0">
                        {item.step}
                      </div>
                      <div>
                        <h4 className="font-semibold text-primary-foreground mb-1">{item.title}</h4>
                        <p className="text-xs text-primary-foreground/75">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { icon: Mail, label: "Email", value: "info@universe.edu", color: "text-blue-600" },
                  { icon: Phone, label: "Phone", value: "+94 11 754 4801", color: "text-green-600" },
                ].map((item) => (
                  <div key={item.label} className="bg-card rounded-xl p-5 shadow-card hover:shadow-card-hover transition-all">
                    <div className={`w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3 ${item.color}`}>
                      <item.icon className="h-5 w-5" />
                    </div>
                    <h4 className="font-semibold text-foreground text-sm mb-1 font-sans">{item.label}</h4>
                    <p className="text-muted-foreground text-sm">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="bg-card rounded-xl p-5 shadow-card">
                <div className="flex gap-3 mb-3">
                  <MapPin className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-foreground text-sm mb-1 font-sans">Campus Location</h4>
                    <p className="text-muted-foreground text-sm">New Kandy Road, Malabe, Sri Lanka</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl p-5 text-white">
                <div className="flex gap-3 mb-3">
                  <Clock className="h-5 w-5 text-orange-300 flex-shrink-0" />
                  <h4 className="font-semibold text-sm">Office Hours</h4>
                </div>
                <div className="space-y-1.5 text-sm text-white/80 pl-8">
                  <p>Monday - Friday: 8:30 AM - 5:00 PM</p>
                  <p>Saturday: 9:00 AM - 1:00 PM</p>
                  <p>Sunday: Closed</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              className="bg-card rounded-2xl border border-border p-8 shadow-card"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="text-2xl font-bold font-display text-foreground">Submit Support Ticket</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    We’ll send this to our admin support queue with full tracking.
                  </p>
                </div>
                <Badge variant="outline" className="w-fit">
                  {isAuthenticated ? "✓ Signed-in" : "Guest"}
                </Badge>
              </div>

              {error && (
                <motion.div
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {error}
                </motion.div>
              )}

              {success && (
                <motion.div
                  className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {success}
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {!isAuthenticated && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <Input
                        value={form.name}
                        onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                        placeholder="Your Name"
                        required
                      />
                      <Input
                        type="email"
                        value={form.email}
                        onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                        placeholder="Your Email"
                        required
                      />
                    </div>

                    <Input
                      value={form.phoneNumber}
                      onChange={(event) => setForm((prev) => ({ ...prev, phoneNumber: event.target.value }))}
                      placeholder="Phone Number (Optional)"
                    />
                  </>
                )}

                <Input
                  value={form.subject}
                  onChange={(event) => setForm((prev) => ({ ...prev, subject: event.target.value }))}
                  placeholder="Ticket Subject (minimum 5 characters)"
                  minLength={5}
                  required
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <select
                    value={form.category}
                    onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value as SupportTicketCategory }))}
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {supportTicketCategoryOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={form.priority}
                    onChange={(event) => setForm((prev) => ({ ...prev, priority: event.target.value as SupportTicketPriority }))}
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {supportTicketPriorityOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Textarea
                    value={form.description}
                    onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                    placeholder="Describe your issue in detail: what happened, when it started, which feature is affected, and what outcome you need..."
                    rows={7}
                    minLength={MIN_DESCRIPTION_LENGTH}
                    required
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Minimum {MIN_DESCRIPTION_LENGTH} characters required</span>
                    <span className={form.description.trim().length >= MIN_DESCRIPTION_LENGTH ? "text-green-600" : "text-orange-600"}>
                      {form.description.trim().length}/{MIN_DESCRIPTION_LENGTH}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground border border-muted">
                  💡 <strong>Tip:</strong> Include booking IDs, event names, page URLs, timestamps, and screenshots if available.
                </div>

                <Button className="w-full" size="lg" disabled={submitting}>
                  <Send className="h-4 w-4" />
                  {submitting ? "Sending Ticket..." : "Send Ticket to Admin"}
                </Button>
              </form>

              <div className="mt-6 rounded-xl border border-border bg-slate-50 p-4 text-sm text-slate-700">
                {isAuthenticated ? (
                  <p>
                    📋 Track all your tickets and responses in{" "}
                    <Link to={isAdmin() ? "/admin/dashboard" : "/my-tickets"} className="font-semibold text-primary hover:underline">
                      {isAdmin() ? "the admin dashboard" : "My Tickets"}
                    </Link>.
                  </p>
                ) : (
                  <p>
                    🔐 Want tracking after submission?{" "}
                    <Link to="/login" className="font-semibold text-primary hover:underline">
                      Sign in
                    </Link>{" "}
                    to manage your support history.
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <SectionLabel label="Location" />
            <SectionHeading>Find Us on Campus</SectionHeading>
            <p className="text-muted-foreground mt-3">Visit our support office during working hours</p>
          </div>
          <motion.div
            className="rounded-2xl overflow-hidden shadow-card h-96 border border-border"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3961.012456!2d79.9710!3d6.9147!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNsKwNTQnNTMuMCJOIDc5wrA1OCcxNS42IkU!5e0!3m2!1sen!2slk!4v1234567890"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              title="Campus Map"
            />
          </motion.div>
        </div>
      </section>

      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-10">
            <SectionLabel label="FAQ" />
            <SectionHeading>Frequently Asked Questions</SectionHeading>
            <p className="text-muted-foreground mt-3">Quick answers to common support questions</p>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                className="bg-card rounded-xl shadow-card overflow-hidden hover:shadow-card-hover transition-all"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-muted/30 transition-colors"
                >
                  <span className="font-semibold text-foreground text-sm font-sans pr-4">{faq.q}</span>
                  <div className="flex-shrink-0">
                    {openFaq === i ? (
                      <ChevronUp className="h-5 w-5 text-primary" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                </button>
                {openFaq === i && (
                  <motion.div
                    className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-border pt-4"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {faq.a}
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Contact;
