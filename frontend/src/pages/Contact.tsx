import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Headphones,
  ImageIcon,
  LifeBuoy,
  Mail,
  MapPin,
  Paperclip,
  Phone,
  ShieldCheck,
  Clock,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { motion } from "framer-motion";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { supportTicketService } from "@/services/supportTicketService";
import {
  supportTicketCategoryOptions,
  type SupportTicketCategory,
  type SupportTicketFaqSuggestion,
} from "@/types/supportTicket";

const MIN_DESCRIPTION_LENGTH = 10;

const inferSupportCategory = (text: string): SupportTicketCategory => {
  const normalized = text.toLowerCase();

  if (normalized.includes("study booking") || normalized.includes("study area") || normalized.includes("study") || normalized.includes("seat") || normalized.includes("library")) {
    return "study-area";
  }

  if (normalized.includes("event") || normalized.includes("registration") || normalized.includes("volunteer") || normalized.includes("schedule")) {
    return "event-management";
  }

  if (normalized.includes("payment") || normalized.includes("fee") || normalized.includes("refund") || normalized.includes("billing") || normalized.includes("invoice")) {
    return "payment-issue";
  }

  if (normalized.includes("sports booking") || normalized.includes("facility") || normalized.includes("court") || normalized.includes("ground") || normalized.includes("reserve")) {
    return "sports-booking";
  }

  if (normalized.includes("leaderboard") || normalized.includes("points") || normalized.includes("match result") || normalized.includes("player stat")) {
    return "sports-city";
  }

  if (normalized.includes("council") || normalized.includes("attendance") || normalized.includes("task") || normalized.includes("role")) {
    return "sports-council";
  }

  if (normalized.includes("team management") || normalized.includes("captain") || normalized.includes("join request") || normalized.includes("announcement")) {
    return "team-management";
  }

  if (normalized.includes("media") || normalized.includes("poster") || normalized.includes("gallery") || normalized.includes("upload")) {
    return "media-club";
  }

  if (normalized.includes("login") || normalized.includes("password") || normalized.includes("account") || normalized.includes("verification") || normalized.includes("otp") || normalized.includes("auth")) {
    return "account-access";
  }

  if (normalized.includes("course") || normalized.includes("module") || normalized.includes("lecture") || normalized.includes("assignment") || normalized.includes("grade") || normalized.includes("exam")) {
    return "course-issue";
  }

  if (normalized.includes("bug") || normalized.includes("error") || normalized.includes("crash") || normalized.includes("technical")) {
    return "technical-issue";
  }

  return "general-inquiry";
};

const faqs = [
  { q: "How do I track the progress of my issue?", a: "If you are signed in, every ticket you submit is available in My Tickets. You can monitor automatic status changes, admin responses, and final resolution notes there." },
  { q: "What should I include in a support ticket?", a: "Share the page or feature involved, any booking or event reference, what happened, when it started, and the exact outcome you need. Clear details help admins resolve issues faster." },
  { q: "Can I raise tickets for account access issues?", a: "Yes. Choose the Account Access category for login problems, password issues, or permission-related requests so the admin team can route it correctly." },
  { q: "What happens if I still need help after a ticket is resolved?", a: "Once you review a resolved ticket, it closes automatically. If the issue is still not fixed, create a linked reply ticket from My Tickets so admins can see the previous case reference." },
  { q: "Can guests use the support page?", a: "Yes. Guests can submit a ticket from the contact page with their name and email. Signed-in users also get a personal ticket dashboard for tracking progress and creating reply tickets later." },
];

const Contact = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [aiRawText, setAiRawText] = useState("");
  const [aiError, setAiError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [faqSuggestions, setFaqSuggestions] = useState<SupportTicketFaqSuggestion[]>([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    subject: "",
    category: "general-inquiry" as SupportTicketCategory,
    description: "",
  });
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setAttachment(null);
      setAttachmentPreview(null);
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      setError("Only JPG, PNG, WEBP, or GIF images are allowed.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Attachment must be under 10 MB.");
      return;
    }
    setAttachment(file);
    setAttachmentPreview(URL.createObjectURL(file));
  };

  const clearAttachment = () => {
    setAttachment(null);
    setAttachmentPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  useEffect(() => {
    const text = `${form.subject} ${form.description}`.trim();
    if (text.length < 6) {
      setFaqSuggestions([]);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        const suggestions = await supportTicketService.getFaqSuggestions(text, form.category);
        setFaqSuggestions(suggestions);
      } catch {
        setFaqSuggestions([]);
      }
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [form.subject, form.description, form.category]);

  useEffect(() => {
    const text = `${form.subject} ${form.description}`.trim();
    if (text.length < 3) {
      return;
    }

    const inferredCategory = inferSupportCategory(text);
    if (inferredCategory !== "general-inquiry" && inferredCategory !== form.category) {
      setForm((prev) => ({ ...prev, category: inferredCategory }));
    }
  }, [form.subject, form.description]);

  useEffect(() => {
    if (!user) return;

    setForm((prev) => ({
      ...prev,
      name: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
      phoneNumber: user.phoneNumber || prev.phoneNumber,
    }));
  }, [user]);

  const handleAiAutofill = async () => {
    const trimmedInput = aiRawText.trim();
    if (trimmedInput.length < 6) {
      setAiError("Please enter a bit more detail so AI can fill the form correctly.");
      return;
    }

    try {
      setAiLoading(true);
      setAiError("");
      setError("");

      const suggestion = await supportTicketService.getAiIntakeSuggestion({ text: trimmedInput });
      const rawDescription = suggestion.description?.trim() || suggestion.translatedEnglishText?.trim();
      // Strip any "Original user message:" suffix appended by the AI backend
      const suggestedDescription = rawDescription
        ? rawDescription.replace(/\n*\n?Original user message[:：].*$/si, "").trim()
        : rawDescription;
      const suggestedSubject = suggestion.subject?.trim();
      const resolvedCategory = suggestion.category || inferSupportCategory(`${suggestedSubject ?? ""} ${suggestedDescription ?? ""}`);

      setForm((prev) => ({
        ...prev,
        name: !isAuthenticated && suggestion.requesterName?.trim() ? suggestion.requesterName.trim() : prev.name,
        email: !isAuthenticated && suggestion.requesterEmail?.trim() ? suggestion.requesterEmail.trim() : prev.email,
        phoneNumber: !isAuthenticated && suggestion.requesterPhoneNumber?.trim() ? suggestion.requesterPhoneNumber.trim() : prev.phoneNumber,
        subject: suggestedSubject || prev.subject,
        category: resolvedCategory,
        description: suggestedDescription || prev.description,
      }));

      setSuccess("AI translated your message to professional English and filled the support form. Review it, then submit your ticket.");
      setIsAiDialogOpen(false);
      setAiRawText("");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to translate and autofill. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };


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
        description: trimmedDescription,
        source: "contact-page",
        attachment: attachment ?? undefined,
      };

      const created = await supportTicketService.createTicket(payload);

      setSuccess(`Ticket ${created.ticketCode} has been sent to the admin support queue. After it is resolved, you can create a linked reply ticket from My Tickets if the issue continues.`);
      setForm((prev) => ({
        ...prev,
        phoneNumber: isAuthenticated ? prev.phoneNumber : "",
        subject: "",
        category: "general-inquiry",
        description: "",
      }));
      clearAttachment();
      setFaqSuggestions([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const trackingLink = isAuthenticated ? (isAdmin() ? "/admin/dashboard" : "/my-tickets") : "/login";
  const trackingLabel = isAuthenticated ? (isAdmin() ? "Open Admin Dashboard" : "Open My Tickets") : "Login to Track";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/about-hero.jpg"
        title={<>Get in <span className="text-primary">Touch</span></>}
        subtitle="We are here to help. Submit a support ticket, track the automatic workflow, and create a reply ticket later if the issue comes back."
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
                title: "Clear Intake",
                text: "Each new issue starts as its own ticket, so nothing gets buried inside a long chat thread.",
                color: "text-amber-500"
              },
              {
                icon: ShieldCheck,
                title: "Automatic Status",
                text: "Tickets move from open to in progress to resolved and then close automatically after you review them.",
                color: "text-emerald-500"
              },
              {
                icon: Headphones,
                title: "Reply Ticket Ready",
                text: "If a resolved issue still needs work, you can open a linked reply ticket with the old case as reference.",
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
              Submit the issue once, let the system track it automatically, and continue later with a linked reply ticket only if needed.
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
              <div className="gradient-primary rounded-2xl p-8 text-white shadow-card">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 mb-5">
                  <LifeBuoy className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-2xl font-bold font-display mb-3">Support Process</h3>
                <p className="text-white/80 text-sm mb-6 leading-relaxed">
                  From first report to final resolution, every step stays clear and easy to follow.
                </p>
                <div className="space-y-3">
                  {[
                    { step: "01", title: "Submit Ticket", text: "Describe the issue once with the details admins need." },
                    { step: "02", title: "Admin Review", text: "An admin opens the ticket, which moves it into progress automatically." },
                    { step: "03", title: "Resolve Or Reply Later", text: "You review the resolution, and if needed, create a linked reply ticket from My Tickets." },
                  ].map((item) => (
                    <div key={item.step} className="flex gap-4 p-4 rounded-xl bg-white/10 hover:bg-white/15 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white flex-shrink-0 shadow-sm">
                        {item.step}
                      </div>
                      <div>
                        <h4 className="font-semibold text-white mb-0.5">{item.title}</h4>
                        <p className="text-xs text-white/70">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { icon: Mail, label: "Email", value: "info@universe.edu" },
                  { icon: Phone, label: "Phone", value: "+94 11 754 4801" },
                ].map((item) => (
                  <div key={item.label} className="bg-card rounded-xl p-5 shadow-card hover:shadow-card-hover transition-all hover:-translate-y-0.5">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3 text-primary">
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

              <div className="rounded-xl border border-border bg-card p-5 shadow-card">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Clock className="h-4.5 w-4.5" />
                  </div>
                  <h4 className="font-semibold text-foreground text-sm font-sans">Office Hours</h4>
                </div>
                <div className="space-y-2 text-sm">
                  {[
                    { day: "Mon - Fri", hours: "8:30 AM - 5:00 PM" },
                    { day: "Saturday", hours: "9:00 AM - 1:00 PM" },
                    { day: "Sunday", hours: "Closed" },
                  ].map((row) => (
                    <div key={row.day} className="flex items-center justify-between">
                      <span className="text-muted-foreground">{row.day}</span>
                      <span className={`font-medium ${row.hours === "Closed" ? "text-red-500" : "text-foreground"}`}>{row.hours}</span>
                    </div>
                  ))}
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
                    We will send this to the admin support queue with full tracking and a clean ticket history.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => {
                      setAiError("");
                      setIsAiDialogOpen(true);
                    }}
                  >
                    <Sparkles className="h-4 w-4" />
                    AI Form Helper
                  </Button>
                  <Badge variant="outline" className="w-fit">
                    {isAuthenticated ? "Signed In" : "Guest"}
                  </Badge>
                </div>
              </div>

              <Dialog
                open={isAiDialogOpen}
                onOpenChange={(open) => {
                  setIsAiDialogOpen(open);
                  if (!open) {
                    setAiError("");
                  }
                }}
              >
                <DialogContent className="sm:max-w-xl">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      AI English Support Assistant
                    </DialogTitle>
                    <DialogDescription>
                      Enter your issue in any language. AI will translate it into professional English and prepare the form fields for you.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-3">
                    <Textarea
                      value={aiRawText}
                      onChange={(event) => setAiRawText(event.target.value)}
                      rows={8}
                      placeholder="Example: I tried to book a study area seat, but I got an error and the booking was not confirmed..."
                    />
                    {aiError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                        {aiError}
                      </div>
                    )}
                  </div>

                  <DialogFooter>
                    <Button type="button" variant="outline" disabled={aiLoading} onClick={() => setIsAiDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="button" onClick={handleAiAutofill} disabled={aiLoading || aiRawText.trim().length < 6}>
                      {aiLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {aiLoading ? "Translating..." : "Translate & Fill Form"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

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
                  onChange={(event) => setForm((prev) => ({
                    ...prev,
                    subject: event.target.value,
                    category: inferSupportCategory(`${event.target.value} ${prev.description}`),
                  }))}
                  placeholder="Ticket Subject (minimum 5 characters)"
                  minLength={5}
                  required
                />

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Category</label>
                  <select
                    value={form.category}
                    onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value as SupportTicketCategory }))}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                  >
                    {supportTicketCategoryOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {faqSuggestions.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">Before You Submit</p>
                    <div className="mt-2 space-y-2 text-sm text-amber-900">
                      {faqSuggestions.map((item) => (
                        <div key={item.question}>
                          <p className="font-semibold">{item.question}</p>
                          <p>{item.answer}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Ticket Flow</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {[
                      { title: "Open", text: "Your ticket is created and waits for admin review." },
                      { title: "In Progress", text: "Opening the ticket on the admin side changes the status automatically." },
                      { title: "Resolved / Closed", text: "After you review a resolved ticket, it closes automatically. If needed, create a reply ticket later." },
                    ].map((item) => (
                      <div key={item.title} className="rounded-xl bg-background/80 p-4 shadow-sm">
                        <p className="text-sm font-semibold text-foreground">{item.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Description</label>
                  <Textarea
                    value={form.description}
                    onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                    placeholder="Describe your issue in detail: what happened, when it started, which feature is affected, and what outcome you need..."
                    rows={7}
                    minLength={MIN_DESCRIPTION_LENGTH}
                    required
                    className="resize-none"
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Minimum {MIN_DESCRIPTION_LENGTH} characters required</span>
                    <span className={form.description.trim().length >= MIN_DESCRIPTION_LENGTH ? "text-green-600 font-medium" : "text-orange-500 font-medium"}>
                      {form.description.trim().length}/{MIN_DESCRIPTION_LENGTH}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground border border-muted">
                  <strong>Tip:</strong> Include booking IDs, event names, page URLs, timestamps, and screenshots if available.
                </div>

                {/* Attachment Upload Field */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5" />
                    Screenshot / Attachment
                    <span className="text-muted-foreground/60 normal-case font-normal">(optional - JPG, PNG, WEBP, GIF - max 10 MB)</span>
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    id="ticket-attachment"
                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                  />

                  {!attachmentPreview ? (
                    <label
                      htmlFor="ticket-attachment"
                      className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-primary/25 bg-primary/5 px-4 py-6 cursor-pointer hover:bg-primary/10 hover:border-primary/40 transition-all group"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleFileChange(e.dataTransfer.files?.[0] ?? null);
                      }}
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
                        <ImageIcon className="h-6 w-6 text-primary" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-semibold text-primary">Click to upload or drag & drop</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Screenshots help admins resolve your issue faster</p>
                      </div>
                    </label>
                  ) : (
                    <div className="relative rounded-xl border border-primary/30 bg-primary/5 overflow-hidden">
                      <img
                        src={attachmentPreview}
                        alt="Attachment preview"
                        className="w-full max-h-48 object-cover"
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Paperclip className="h-3.5 w-3.5 text-white/80" />
                          <span className="text-xs text-white truncate max-w-[200px]">{attachment?.name}</span>
                          <span className="text-xs text-white/60">({attachment ? (attachment.size / 1024).toFixed(0) : 0} KB)</span>
                        </div>
                        <button
                          type="button"
                          onClick={clearAttachment}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 hover:bg-white/40 transition-colors"
                        >
                          <X className="h-3.5 w-3.5 text-white" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <Button className="w-full" size="lg" disabled={submitting}>
                  <Send className="h-4 w-4" />
                  {submitting
                    ? (attachment ? "Uploading Screenshot & Sending..." : "Sending Ticket...")
                    : "Send Ticket to Admin"}
                </Button>
              </form>

              <div className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
                {isAuthenticated ? (
                  <div className="space-y-2 text-foreground">
                    <p>
                      Track all your tickets, resolutions, and reply-ticket history in{" "}
                      <Link to={isAdmin() ? "/admin/dashboard" : "/my-tickets"} className="font-semibold text-primary hover:underline inline-flex items-center gap-1">
                        {isAdmin() ? "the Admin Dashboard" : "My Tickets"}
                      </Link>.
                    </p>
                    {!isAdmin() && (
                      <p className="text-muted-foreground">
                        If a resolved issue still is not fixed, open the old ticket in My Tickets and create a linked reply ticket there.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-foreground">
                    Want to track your ticket later?{" "}
                    <Link to="/login" className="font-semibold text-primary hover:underline">
                      Sign in
                    </Link>{" "}
                    to view your support history and create reply tickets when needed.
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



