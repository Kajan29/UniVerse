import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Clock3,
  ImageIcon,
  LifeBuoy,
  MessageSquareText,
  Paperclip,
  RefreshCcw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionHeading, SectionLabel } from "@/components/landing/SectionComponents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { supportTicketService } from "@/services/supportTicketService";
import {
  formatSupportTicketLabel,
  supportTicketCategoryOptions,
  type SupportTicket,
  type SupportTicketCategory,
} from "@/types/supportTicket";

const MIN_DESCRIPTION_LENGTH = 10;

const statusClasses: Record<string, string> = {
  open: "bg-blue-50 text-blue-700 border-blue-200",
  "in-progress": "bg-amber-50 text-amber-700 border-amber-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
};

const priorityClasses: Record<string, string> = {
  low: "bg-slate-100 text-slate-700 border-slate-200",
  medium: "bg-orange-50 text-orange-700 border-orange-200",
  high: "bg-rose-50 text-rose-700 border-rose-200",
  urgent: "bg-red-100 text-red-700 border-red-300",
};

const isActiveTicket = (ticket: SupportTicket): boolean =>
  ticket.status === "open" || ticket.status === "in-progress";

const SupportTickets = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [ticketFollowUpDrafts, setTicketFollowUpDrafts] = useState<Record<number, string>>({});
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null);
  const [form, setForm] = useState({
    subject: "",
    category: "general-inquiry" as SupportTicketCategory,
    description: "",
  });
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastSeenTicketStateRef = useRef<Record<number, string>>({});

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
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const loadTickets = useCallback(async (options?: { silent?: boolean }) => {
    try {
      if (!options?.silent) {
        setLoading(true);
      }

      setError("");
      const data = await supportTicketService.getMyTickets();
      const previousStates = lastSeenTicketStateRef.current;

      if (Object.keys(previousStates).length > 0) {
        const changedTicket = data.find(
          (ticket) => previousStates[ticket.id] && previousStates[ticket.id] !== `${ticket.status}|${ticket.updatedAtUtc}`,
        );

        if (changedTicket) {
          setSuccessMessage(
            `Ticket ${changedTicket.ticketCode} was updated to ${formatSupportTicketLabel(changedTicket.status)}.`,
          );
        }
      }

      setTickets(data);
      lastSeenTicketStateRef.current = Object.fromEntries(
        data.map((ticket) => [ticket.id, `${ticket.status}|${ticket.updatedAtUtc}`]),
      );
      setExpandedTicketId((current) => (current && data.some((ticket) => ticket.id === current) ? current : null));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tickets.");
    } finally {
      if (!options?.silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void loadTickets({ silent: true });
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [loadTickets]);

  const stats = useMemo(
    () => ({
      total: tickets.length,
      open: tickets.filter((ticket) => ticket.status === "open").length,
      active: tickets.filter((ticket) => isActiveTicket(ticket)).length,
      resolved: tickets.filter((ticket) => ticket.status === "resolved" || ticket.status === "closed").length,
    }),
    [tickets],
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user?.email) {
      setError("Unable to submit ticket. Please make sure you are logged in and your email is available.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccessMessage("");

      const userName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
      const created = await supportTicketService.createTicket({
        name: userName || user.email,
        email: user.email,
        subject: form.subject,
        category: form.category,
        description: form.description,
        source: "student-support-center",
        attachment: attachment ?? undefined,
      });

      setTickets((prev) => [created, ...prev]);
      lastSeenTicketStateRef.current[created.id] = `${created.status}|${created.updatedAtUtc}`;
      setExpandedTicketId(created.id);
      setForm({ subject: "", category: "general-inquiry", description: "" });
      clearAttachment();
      setSuccessMessage(`Ticket ${created.ticketCode} was created successfully. We will notify you when the admin team updates it.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenTicket = async (ticket: SupportTicket) => {
    try {
      setError("");

      if (expandedTicketId === ticket.id) {
        setExpandedTicketId(null);
        return;
      }

      if (ticket.status === "resolved") {
        const updated = await supportTicketService.acknowledgeResolvedTicket(ticket.id);
        setTickets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        lastSeenTicketStateRef.current[updated.id] = `${updated.status}|${updated.updatedAtUtc}`;
        setExpandedTicketId(updated.id);
        setSuccessMessage(
          `You reviewed ${updated.ticketCode}. It is now closed. If the issue is still not fixed, create a linked reply ticket.`,
        );
        return;
      }

      setExpandedTicketId(ticket.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open ticket details.");
    }
  };

  const handleCreateFollowUp = async (ticket: SupportTicket) => {
    const reason = ticketFollowUpDrafts[ticket.id]?.trim();
    if (!reason || reason.length < 5) {
      setError("Reply ticket reason must be at least 5 characters.");
      return;
    }

    try {
      setError("");
      const created = await supportTicketService.reopenMyTicket(ticket.id, { reason });
      setTicketFollowUpDrafts((prev) => ({ ...prev, [ticket.id]: "" }));
      setSuccessMessage(
        `Reply ticket ${created.ticketCode} was created and linked to ${ticket.ticketCode}. The admin team can now review both tickets together.`,
      );
      await loadTickets({ silent: true });
      setExpandedTicketId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create reply ticket.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/about-hero.jpg"
        title={<>My <span className="text-primary">Support Tickets</span></>}
        subtitle="Create a ticket, track progress, and review admin responses from one place."
        breadcrumb={{ label: "Home", current: "My Tickets" }}
      >
        <div className="flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <a href="#new-ticket" className="inline-flex items-center gap-2">
              <LifeBuoy className="h-5 w-5" />
              Create Ticket
            </a>
          </Button>
          <Button variant="heroGhost" size="lg" asChild>
            <Link to="/contact" className="inline-flex items-center gap-2">
              Contact Page <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </HeroSection>

      <main className="pb-16">
        <section className="py-16 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <SectionLabel label="Overview" />
              <SectionHeading>Your Support Status</SectionHeading>
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              {[
                { label: "Total Tickets", value: stats.total, icon: LifeBuoy, color: "text-primary" },
                { label: "Open", value: stats.open, icon: AlertCircle, color: "text-blue-600" },
                { label: "Active Cases", value: stats.active, icon: Clock3, color: "text-amber-600" },
                { label: "Resolved", value: stats.resolved, icon: ShieldCheck, color: "text-emerald-600" },
              ].map((item, index) => (
                <motion.div
                  key={item.label}
                  className="bg-card rounded-2xl p-5 shadow-card hover:shadow-card-hover transition-all"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.06 }}
                >
                  <item.icon className={`mb-3 h-5 w-5 ${item.color}`} />
                  <p className="text-2xl font-bold text-foreground">{item.value}</p>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section id="new-ticket" className="container mx-auto px-4 py-6">
          <div className="grid gap-8 lg:grid-cols-[1.1fr,1.4fr]">
            <Card className="border-border shadow-card">
              <CardHeader>
                <CardTitle className="text-2xl">Open a New Ticket</CardTitle>
                <CardDescription>
                  Share the issue clearly so the admin team can assign and resolve it faster.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {error && (
                  <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {successMessage && (
                  <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {successMessage}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="rounded-xl border border-border bg-primary/5 px-4 py-3 text-sm text-foreground flex items-center gap-2">
                    <span className="text-muted-foreground">Submitting as</span>
                    <span className="font-semibold text-foreground">{user?.firstName} {user?.lastName}</span>
                    <span className="text-muted-foreground">-</span>
                    <span className="font-medium text-primary">{user?.email}</span>
                  </div>

                  <Input
                    value={form.subject}
                    onChange={(event) => setForm((prev) => ({ ...prev, subject: event.target.value }))}
                    placeholder="Short ticket subject (minimum 5 characters)"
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

                  <div className="space-y-2">
                    <Textarea
                      value={form.description}
                      onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                      placeholder="Describe what happened, when it started, and what outcome you need."
                      rows={7}
                      minLength={MIN_DESCRIPTION_LENGTH}
                      required
                    />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Minimum {MIN_DESCRIPTION_LENGTH} characters required</span>
                      <span className={form.description.length >= MIN_DESCRIPTION_LENGTH ? "text-green-600" : "text-orange-600"}>
                        {form.description.length}/{MIN_DESCRIPTION_LENGTH}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground border border-muted">
                    <strong>Helpful details:</strong> affected page, booking reference, event name, screenshots, and exact error messages.
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                      <Paperclip className="h-3.5 w-3.5" />
                      Screenshot / Attachment
                      <span className="text-muted-foreground/60 normal-case font-normal">(optional - JPG, PNG, WEBP - max 10 MB)</span>
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      id="my-ticket-attachment"
                      onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
                    />
                    {!attachmentPreview ? (
                      <label
                        htmlFor="my-ticket-attachment"
                        className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-primary/25 bg-primary/5 px-4 py-5 cursor-pointer hover:bg-primary/10 hover:border-primary/40 transition-all group"
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => {
                          event.preventDefault();
                          handleFileChange(event.dataTransfer.files?.[0] ?? null);
                        }}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
                          <ImageIcon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-semibold text-primary">Click to attach or drag and drop</p>
                          <p className="text-xs text-muted-foreground mt-0.5">Screenshots help admins resolve issues faster</p>
                        </div>
                      </label>
                    ) : (
                      <div className="relative rounded-xl border border-primary/30 bg-primary/5 overflow-hidden">
                        <img src={attachmentPreview} alt="Preview" className="w-full max-h-40 object-cover" />
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Paperclip className="h-3.5 w-3.5 text-white/80" />
                            <span className="text-xs text-white truncate max-w-[140px]">{attachment?.name}</span>
                          </div>
                          <button type="button" onClick={clearAttachment} className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 hover:bg-white/40 transition-colors">
                            <X className="h-3.5 w-3.5 text-white" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    <Send className="h-4 w-4" />
                    {submitting ? "Submitting Ticket..." : "Submit Ticket"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-foreground">My Tickets</h2>
                  <p className="text-sm text-muted-foreground">See admin responses, reply-ticket references, and final resolutions.</p>
                </div>
                <Button variant="outline" onClick={() => void loadTickets()} disabled={loading}>
                  <RefreshCcw className="h-4 w-4" />
                  Refresh
                </Button>
              </div>

              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((item) => (
                    <Card key={item} className="border-border shadow-card">
                      <CardContent className="p-5 space-y-3">
                        <div className="flex flex-wrap gap-2">
                          <Skeleton className="h-5 w-20 rounded-full" />
                          <Skeleton className="h-5 w-16 rounded-full" />
                          <Skeleton className="h-5 w-24 rounded-full" />
                          <Skeleton className="h-5 w-28" />
                        </div>
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-4/5" />
                        <div className="flex gap-6">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-4 w-28" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : tickets.length === 0 ? (
                <Card className="border-dashed border-border shadow-card">
                  <CardContent className="py-12 text-center">
                    <MessageSquareText className="mx-auto h-10 w-10 text-muted-foreground/60" />
                    <h3 className="mt-4 text-lg font-semibold text-foreground">No support tickets yet</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      When you create your first ticket, the full admin workflow will appear here.
                    </p>
                    <Button asChild className="mt-4">
                      <Link to="/contact">Open Public Support Page</Link>
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {tickets.map((ticket) => (
                    <motion.div
                      key={ticket.id}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                    >
                      <Card className="border-border shadow-card hover:shadow-card-hover transition-all">
                        <CardContent className="p-5">
                          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge className={`border ${statusClasses[ticket.status] || statusClasses.open}`}>
                                  {formatSupportTicketLabel(ticket.status)}
                                </Badge>
                                <Badge className={`border ${priorityClasses[ticket.priority] || priorityClasses.medium}`}>
                                  {formatSupportTicketLabel(ticket.priority)}
                                </Badge>
                                <Badge variant="outline">{formatSupportTicketLabel(ticket.category)}</Badge>
                                {ticket.parentTicket && (
                                  <Badge className="border border-amber-300 bg-amber-100 text-amber-800">
                                    Reply ticket for {ticket.parentTicket.ticketCode}
                                  </Badge>
                                )}
                                {ticket.tags?.slice(0, 3).map((tag) => (
                                  <Badge key={`${ticket.id}-${tag}`} variant="outline">#{tag}</Badge>
                                ))}
                                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                                  {ticket.ticketCode}
                                </span>
                              </div>

                              <div>
                                <h3 className="text-lg font-semibold text-foreground">{ticket.subject}</h3>
                                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                                  {ticket.description}
                                </p>
                              </div>
                            </div>

                            <div className="rounded-2xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground md:min-w-60">
                              <p>
                                Created{" "}
                                <span className="font-medium text-foreground">
                                  {formatDistanceToNowStrict(new Date(ticket.createdAtUtc), { addSuffix: true })}
                                </span>
                              </p>
                              <p className="mt-1">
                                Updated{" "}
                                <span className="font-medium text-foreground">
                                  {formatDistanceToNowStrict(new Date(ticket.updatedAtUtc), { addSuffix: true })}
                                </span>
                              </p>
                              <p className="mt-1">
                                Assigned to{" "}
                                <span className="font-medium text-foreground">
                                  {ticket.assignedAdminName || "Pending assignment"}
                                </span>
                              </p>
                              <Button
                                type="button"
                                variant="outline"
                                className="mt-4 w-full"
                                onClick={() => void handleOpenTicket(ticket)}
                              >
                                {expandedTicketId === ticket.id
                                  ? "Hide Details"
                                  : ticket.status === "resolved"
                                    ? "Open Resolution"
                                    : "Open Details"}
                              </Button>
                            </div>
                          </div>

                          {expandedTicketId === ticket.id && (
                            <>
                              {ticket.parentTicket && (
                                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800">Previous Ticket Reference</p>
                                  <p className="mt-2 text-sm font-semibold text-amber-950">
                                    {ticket.parentTicket.ticketCode} - {ticket.parentTicket.subject}
                                  </p>
                                  <p className="mt-2 text-sm text-amber-900">
                                    Status: {formatSupportTicketLabel(ticket.parentTicket.status)}
                                  </p>
                                  <p className="mt-1 whitespace-pre-line text-sm text-amber-900">
                                    {ticket.parentTicket.resolutionSummary || ticket.parentTicket.description}
                                  </p>
                                  {ticket.followUpReason && (
                                    <p className="mt-3 whitespace-pre-line text-sm text-amber-950">
                                      <span className="font-semibold">Why you created this reply ticket:</span> {ticket.followUpReason}
                                    </p>
                                  )}
                                </div>
                              )}

                              {ticket.attachmentImageUrl && (
                                <a href={ticket.attachmentImageUrl} target="_blank" rel="noopener noreferrer" className="mt-5 block">
                                  <div className="relative inline-block max-w-xs rounded-xl overflow-hidden border border-primary/20 group shadow-sm">
                                    <img
                                      src={ticket.attachmentImageUrl}
                                      alt="Ticket attachment"
                                      className="w-full max-h-40 object-cover group-hover:brightness-90 transition-all"
                                    />
                                  </div>
                                  <p className="mt-1 flex items-center gap-1 text-xs text-primary">
                                    <Paperclip className="h-3 w-3" /> Attached screenshot
                                  </p>
                                </a>
                              )}

                              {(ticket.adminResponse || ticket.resolutionSummary) && (
                                <div className="mt-5 grid gap-4 md:grid-cols-2">
                                  <div className="rounded-2xl border border-border bg-slate-50 p-4">
                                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Admin Response</p>
                                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
                                      {ticket.adminResponse || "No admin response yet."}
                                    </p>
                                  </div>
                                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Resolution</p>
                                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-emerald-900">
                                      {ticket.resolutionSummary || "Resolution will appear here once the ticket is closed."}
                                    </p>
                                  </div>
                                </div>
                              )}

                              <div className="mt-5 rounded-2xl border border-dashed border-border bg-muted/20 p-4">
                                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">How This Works</p>
                                <div className="mt-3 grid gap-3 md:grid-cols-3">
                                  {[
                                    { title: "Open", text: "Your ticket has been created and is waiting for review." },
                                    { title: "In Progress", text: "An admin opened it and is actively working on the issue." },
                                    { title: "Resolved / Closed", text: "Once you view a resolved ticket, it closes automatically. If you still need help, create a reply ticket." },
                                  ].map((step) => (
                                    <div key={step.title} className="rounded-xl bg-background/80 p-4">
                                      <p className="text-sm font-semibold text-foreground">{step.title}</p>
                                      <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
                                    </div>
                                  ))}
                                </div>
                                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                                  Ticket chat has been removed. Each new conversation becomes its own ticket so the admin team can track every round clearly.
                                </div>
                              </div>

                              {(ticket.status === "resolved" || ticket.status === "closed") && (
                                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                                  <p className="text-sm font-semibold text-amber-900">Need more help? Create a linked reply ticket.</p>
                                  <p className="mt-1 text-sm text-amber-800">
                                    The admin team will receive your new ticket together with this previous ticket reference.
                                  </p>
                                  <div className="mt-2 flex gap-2">
                                    <Input
                                      value={ticketFollowUpDrafts[ticket.id] || ""}
                                      onChange={(event) => setTicketFollowUpDrafts((prev) => ({ ...prev, [ticket.id]: event.target.value }))}
                                      placeholder="Tell admin what is still not fixed"
                                    />
                                    <Button type="button" variant="outline" onClick={() => void handleCreateFollowUp(ticket)}>
                                      Create Reply Ticket
                                    </Button>
                                  </div>
                                </div>
                              )}

                              {isActiveTicket(ticket) && (
                                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                                  This ticket is active. If you need another round after the admin resolves it, use the reply ticket option instead of an in-ticket chat.
                                </div>
                              )}

                              {ticket.resolvedAtUtc && (
                                <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
                                  <BadgeCheck className="h-4 w-4" />
                                  Resolved {formatDistanceToNowStrict(new Date(ticket.resolvedAtUtc), { addSuffix: true })}
                                </div>
                              )}
                            </>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default SupportTickets;


