import { useEffect, useMemo, useState } from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  AlertCircle,
  BadgeCheck,
  Clock3,
  LifeBuoy,
  MessageSquareText,
  RefreshCcw,
  Send,
  ShieldCheck,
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
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { supportTicketService } from "@/services/supportTicketService";
import {
  formatSupportTicketLabel,
  supportTicketCategoryOptions,
  supportTicketPriorityOptions,
  type SupportTicket,
  type SupportTicketCategory,
  type SupportTicketPriority,
} from "@/types/supportTicket";
import { Skeleton } from "@/components/ui/skeleton";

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

const SupportTickets = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [form, setForm] = useState({
    subject: "",
    category: "technical-support" as SupportTicketCategory,
    priority: "medium" as SupportTicketPriority,
    description: "",
  });

  const loadTickets = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await supportTicketService.getMyTickets();
      setTickets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tickets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTickets();
  }, []);

  const stats = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((item) => item.status === "open").length,
      active: tickets.filter((item) => item.status === "open" || item.status === "in-progress").length,
      resolved: tickets.filter((item) => item.status === "resolved" || item.status === "closed").length,
    };
  }, [tickets]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Validate user data is available
    if (!user?.email) {
      setError("Unable to submit ticket. Please make sure you are logged in and your email is available.");
      setSubmitting(false);
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccessMessage("");

      const userName = `${user.firstName || ""} ${user.lastName || ""}`.trim();

      const created = await supportTicketService.createTicket({
        name: userName || user.email, // Fallback to email if name is not available
        email: user.email,
        subject: form.subject,
        category: form.category,
        priority: form.priority,
        description: form.description,
        source: "student-support-center",
      });

      setTickets((prev) => [created, ...prev]);
      setForm({
        subject: "",
        category: "technical-support",
        priority: "medium",
        description: "",
      });
      setSuccessMessage(`Ticket ${created.ticketCode} was created successfully. We will notify you when the admin team updates it.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create ticket.");
    } finally {
      setSubmitting(false);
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
              ].map((item, i) => (
                <motion.div
                  key={item.label}
                  className="bg-card rounded-2xl p-5 shadow-card hover:shadow-card-hover transition-all"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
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
                  <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
                    Submitting as <span className="font-semibold text-foreground">{user?.firstName} {user?.lastName}</span>
                    {" "}using <span className="font-semibold text-foreground">{user?.email}</span>.
                  </div>

                  <Input
                    value={form.subject}
                    onChange={(event) => setForm((prev) => ({ ...prev, subject: event.target.value }))}
                    placeholder="Short ticket subject (minimum 5 characters)"
                    minLength={5}
                    required
                  />

                  <div className="grid gap-4 md:grid-cols-2">
                    <select
                      value={form.category}
                      onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value as SupportTicketCategory }))}
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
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

                  <div className="rounded-xl bg-slate-950 px-4 py-3 text-sm text-slate-200">
                    Helpful details: affected page, booking reference, event name, screenshots, and exact error messages.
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
                  <p className="text-sm text-muted-foreground">See admin responses, assigned status, and final resolutions.</p>
                </div>
                <Button variant="outline" onClick={() => void loadTickets()} disabled={loading}>
                  <RefreshCcw className="h-4 w-4" />
                  Refresh
                </Button>
              </div>

              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="border-border shadow-card">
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
                          </div>
                        </div>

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

                        {ticket.resolvedAtUtc && (
                          <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
                            <BadgeCheck className="h-4 w-4" />
                            Resolved {formatDistanceToNowStrict(new Date(ticket.resolvedAtUtc), { addSuffix: true })}
                          </div>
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
