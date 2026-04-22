import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  ArrowUpRight,
  Inbox,
  Loader2,
  RefreshCcw,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
  UserRound,
  Paperclip,
} from "lucide-react";
import { supportTicketService } from "@/services/supportTicketService";
import {
  formatSupportTicketLabel,
  supportTicketCategoryOptions,
  supportTicketPriorityOptions,
  supportTicketStatusOptions,
  type SupportTicket,
  type SupportTicketAnalytics,
  type SupportTicketAdminSummary,
  type SupportTicketCategory,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from "@/types/supportTicket";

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

const sortTicketsByUpdatedAt = (items: SupportTicket[]) =>
  [...items].sort((left, right) => new Date(right.updatedAtUtc).getTime() - new Date(left.updatedAtUtc).getTime());

const isTicketClosed = (ticket: SupportTicket) => ticket.status === "closed";

export const SupportTicketsPage = () => {
  const [summary, setSummary] = useState<SupportTicketAdminSummary | null>(null);
  const [analytics, setAnalytics] = useState<SupportTicketAnalytics | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filters, setFilters] = useState({
    status: "all",
    priority: "all",
    category: "all",
    tag: "",
    search: "",
  });
  const [actionForm, setActionForm] = useState({
    priority: "medium" as SupportTicketPriority,
    adminResponse: "",
    resolutionSummary: "",
    tagsCsv: "",
    assignToMe: true,
  });
  const [isDirty, setIsDirty] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedId) ?? null,
    [selectedId, tickets],
  );

  const updateActionForm = (updater: (prev: typeof actionForm) => typeof actionForm) => {
    setIsDirty(true);
    setActionForm(updater);
  };

  const mergeTicketIntoList = (incoming: SupportTicket) => {
    setTickets((prev) => {
      const exists = prev.some((ticket) => ticket.id === incoming.id);
      const next = exists
        ? prev.map((ticket) => (ticket.id === incoming.id ? incoming : ticket))
        : [incoming, ...prev];
      return sortTicketsByUpdatedAt(next);
    });
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [summaryData, analyticsData, ticketsData] = await Promise.all([
        supportTicketService.getAdminSummary(),
        supportTicketService.getAdminAnalytics(),
        supportTicketService.getAdminTickets({
          status: filters.status === "all" ? undefined : (filters.status as SupportTicketStatus),
          priority: filters.priority === "all" ? undefined : (filters.priority as SupportTicketPriority),
          category: filters.category === "all" ? undefined : (filters.category as SupportTicketCategory),
          tag: filters.tag.trim() || undefined,
          search: filters.search.trim() || undefined,
        }),
      ]);

      setSummary(summaryData);
      setAnalytics(analyticsData);
      setTickets(sortTicketsByUpdatedAt(ticketsData));
      setLastSyncedAt(new Date());
      setSelectedId((current) => {
        if (ticketsData.length === 0) return null;
        if (current && ticketsData.some((ticket) => ticket.id === current)) return current;
        return ticketsData[0].id;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load support tickets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [filters.status, filters.priority, filters.category, filters.tag]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (isDirty) {
        return;
      }

      // Avoid interrupting active form edits.
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === "input" || activeTag === "textarea" || activeTag === "select") {
        return;
      }

      void loadData();
    }, 10000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [filters.status, filters.priority, filters.category, filters.tag, isDirty]);

  useEffect(() => {
    if (!selectedTicket) return;

    setIsDirty(false);
    setActionForm({
      priority: selectedTicket.priority,
      adminResponse: selectedTicket.adminResponse || "",
      resolutionSummary: selectedTicket.resolutionSummary || "",
      tagsCsv: selectedTicket.tags?.join(",") || "",
      assignToMe: !selectedTicket.assignedAdminId,
    });
  }, [selectedTicket?.id]);

  useEffect(() => {
    if (!selectedTicket || isDirty) return;

    setActionForm({
      priority: selectedTicket.priority,
      adminResponse: selectedTicket.adminResponse || "",
      resolutionSummary: selectedTicket.resolutionSummary || "",
      tagsCsv: selectedTicket.tags?.join(",") || "",
      assignToMe: !selectedTicket.assignedAdminId,
    });
  }, [selectedTicket?.updatedAtUtc, isDirty]);

  useEffect(() => {
    if (!selectedTicket || selectedTicket.status !== "open") {
      return;
    }

    let isCancelled = false;

    const openTicket = async () => {
      try {
        const updated = await supportTicketService.openAdminTicket(selectedTicket.id);
        if (isCancelled) {
          return;
        }

        mergeTicketIntoList(updated);
        setSummary(await supportTicketService.getAdminSummary());
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : "Failed to open support ticket.");
        }
      }
    };

    void openTicket();

    return () => {
      isCancelled = true;
    };
  }, [selectedTicket?.id, selectedTicket?.status]);

  const handleSearchSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await loadData();
  };

  const handleOpenReferencedTicket = async (ticketId: number) => {
    try {
      setError("");

      const existing = tickets.find((ticket) => ticket.id === ticketId);
      if (existing) {
        setSelectedId(ticketId);
        return;
      }

      const referenced = await supportTicketService.getAdminTicket(ticketId);
      mergeTicketIntoList(referenced);
      setSelectedId(referenced.id);
      setSuccess(`Opened referenced ticket ${referenced.ticketCode}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open referenced ticket.");
    }
  };

  const handleSave = async () => {
    if (!selectedTicket) return;
    if (isTicketClosed(selectedTicket)) {
      setError("Closed tickets are read-only. Continue the case through a linked reply ticket instead.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const updated = await supportTicketService.updateAdminTicket(selectedTicket.id, {
        priority: actionForm.priority,
        adminResponse: actionForm.adminResponse.trim() || undefined,
        resolutionSummary: actionForm.resolutionSummary.trim() || undefined,
        tagsCsv: actionForm.tagsCsv.trim() || undefined,
        assignToMe: actionForm.assignToMe,
      });

      mergeTicketIntoList(updated);
      setSummary(await supportTicketService.getAdminSummary());
      setSelectedId(updated.id);
      setActionForm({
        priority: updated.priority,
        adminResponse: updated.adminResponse || "",
        resolutionSummary: updated.resolutionSummary || "",
        tagsCsv: updated.tags?.join(",") || "",
        assignToMe: !updated.assignedAdminId,
      });
      setIsDirty(false);
      setSuccess(
        updated.status === "resolved"
          ? `Ticket ${updated.ticketCode} was resolved. It will close automatically after the student views the resolution.`
          : `Ticket ${updated.ticketCode} was updated successfully.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update support ticket.");
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAiResponse = async () => {
    if (!selectedTicket) return;

    try {
      setGenerating(true);
      setError("");
      setSuccess("");

      const response = await supportTicketService.generateAdminTicketResponse(selectedTicket.id, {
        tone: "professional, empathetic, and practical",
        extraContext: actionForm.resolutionSummary.trim() || undefined,
      });

      setIsDirty(true);
      setActionForm((prev) => ({
        ...prev,
        adminResponse: response.suggestedResponse,
      }));
      setSuccess(`AI draft generated with ${response.model}. Review and send when ready.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate AI response.");
    } finally {
      setGenerating(false);
    }
  };

  const saveButtonLabel = !selectedTicket
    ? "Save Ticket"
    : isTicketClosed(selectedTicket)
      ? "Closed Ticket"
      : actionForm.resolutionSummary.trim().length > 0
        ? (selectedTicket.status === "resolved" ? "Save Resolution" : "Resolve Ticket")
        : "Send Progress Update";

  return (
    <div className="space-y-5">
      <div className="gradient-hero rounded-2xl p-5 text-white shadow-card md:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-white/65">Support Operations</p>
            <h1 className="mt-1 text-2xl font-bold md:text-3xl">Ticket Management</h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75 md:text-base">
              Review each issue as its own ticket, resolve it cleanly, and use linked reply tickets when a student needs another round.
            </p>
            {lastSyncedAt && (
              <p className="mt-2 text-xs text-white/70">
                Live sync active - Last updated {lastSyncedAt.toLocaleTimeString()}
              </p>
            )}
          </div>
          <button
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15"
          >
            <RefreshCcw className="h-4 w-4" />
            Refresh Queue
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-6">
        {[
          { label: "Total", value: summary?.totalTickets ?? 0, icon: Inbox, color: "text-foreground" },
          { label: "Open", value: summary?.openTickets ?? 0, icon: Sparkles, color: "text-blue-600" },
          { label: "In Progress", value: summary?.inProgressTickets ?? 0, icon: ArrowUpRight, color: "text-amber-600" },
          { label: "Resolved", value: summary?.resolvedTickets ?? 0, icon: ShieldCheck, color: "text-emerald-600" },
          { label: "Urgent", value: summary?.urgentTickets ?? 0, icon: SendHorizontal, color: "text-red-600" },
          { label: "Unassigned", value: summary?.unassignedTickets ?? 0, icon: UserRound, color: "text-violet-600" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <item.icon className={`mb-3 h-5 w-5 ${item.color}`} />
            <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
            <p className="text-xs text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>

      {analytics && (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Today</p>
              <p className="text-2xl font-bold text-foreground">{analytics.totalToday}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Resolved Today</p>
              <p className="text-2xl font-bold text-emerald-700">{analytics.resolvedToday}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Pending Now</p>
              <p className="text-2xl font-bold text-amber-700">{analytics.pendingNow}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {analytics.commonIssueTypes.map((item) => (
              <span key={item.category} className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-foreground">
                {formatSupportTicketLabel(item.category)}: {item.count}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 lg:grid-cols-[1.2fr,repeat(4,minmax(0,0.75fr)),auto]">
          <input
            value={filters.search}
            onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
            placeholder="Search by ticket code, requester, subject, or email"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />

          <select
            value={filters.status}
            onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="all">All Statuses</option>
            {supportTicketStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(event) => setFilters((prev) => ({ ...prev, priority: event.target.value }))}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="all">All Priorities</option>
            {supportTicketPriorityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(event) => setFilters((prev) => ({ ...prev, category: event.target.value }))}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="all">All Categories</option>
            {supportTicketCategoryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <input
            value={filters.tag}
            onChange={(event) => setFilters((prev) => ({ ...prev, tag: event.target.value }))}
            placeholder="Tag (#payment, bug)"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />

          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-dark"
          >
            Search
          </button>
        </form>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr,1.25fr]">
        <div className="rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="font-semibold text-foreground">Incoming Queue</h2>
              <p className="text-xs text-muted-foreground">Select a ticket to review its full context.</p>
            </div>
            {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>

          <div className="max-h-[720px] overflow-y-auto">
            {!loading && tickets.length === 0 && (
              <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                No tickets matched your current filters.
              </div>
            )}

            {tickets.map((ticket) => (
              <button
                key={ticket.id}
                onClick={() => setSelectedId(ticket.id)}
                className={`w-full border-b border-border px-5 py-4 text-left transition-colors last:border-b-0 ${
                  selectedId === ticket.id ? "bg-primary/5" : "hover:bg-muted/30"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    {ticket.ticketCode}
                  </span>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusClasses[ticket.status] || statusClasses.open}`}>
                    {formatSupportTicketLabel(ticket.status)}
                  </span>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityClasses[ticket.priority] || priorityClasses.medium}`}>
                    {formatSupportTicketLabel(ticket.priority)}
                  </span>
                  {ticket.attachmentImageUrl && (
                    <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-xs font-semibold text-primary">
                      <Paperclip className="h-3 w-3 mr-1" />
                      Attached
                    </span>
                  )}
                  {ticket.parentTicket && (
                    <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      <ArrowUpRight className="h-3 w-3 mr-1" />
                      Reply Ticket
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-sm font-semibold text-foreground">{ticket.subject}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{ticket.description}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {(ticket.tags || []).slice(0, 3).map((tag) => (
                    <span key={`${ticket.id}-${tag}`} className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">#{tag}</span>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{ticket.requesterName}</span>
                  <span>{format(new Date(ticket.updatedAtUtc), "MMM d, p")}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card shadow-card">
          {!selectedTicket ? (
            <div className="flex h-full min-h-[420px] items-center justify-center px-6 text-center text-sm text-muted-foreground">
              Select a support ticket from the queue to inspect it and send an update.
            </div>
          ) : (
            <div className="flex h-full flex-col">
              <div className="border-b border-border px-6 py-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    {selectedTicket.ticketCode}
                  </span>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusClasses[selectedTicket.status] || statusClasses.open}`}>
                    {formatSupportTicketLabel(selectedTicket.status)}
                  </span>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityClasses[selectedTicket.priority] || priorityClasses.medium}`}>
                    {formatSupportTicketLabel(selectedTicket.priority)}
                  </span>
                  {selectedTicket.attachmentImageUrl && (
                    <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-semibold text-primary">
                      <Paperclip className="h-3 w-3 mr-1.5" />
                      Has Attachment
                    </span>
                  )}
                  {selectedTicket.parentTicket && (
                    <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                      <ArrowUpRight className="h-3 w-3 mr-1.5" />
                      Reply Ticket Reference
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-2xl font-semibold text-foreground">{selectedTicket.subject}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Submitted by <span className="font-medium text-foreground">{selectedTicket.requesterName}</span> on{" "}
                  {format(new Date(selectedTicket.createdAtUtc), "PPP 'at' p")}
                </p>
              </div>

              <div className="grid gap-5 p-6 lg:grid-cols-[1fr,0.95fr]">
                <div className="space-y-5">
                  <div className="rounded-2xl bg-muted/30 p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Requester</p>
                    <div className="mt-3 space-y-2 text-sm">
                      <p><span className="font-medium text-foreground">Name:</span> {selectedTicket.requesterName}</p>
                      <p><span className="font-medium text-foreground">Email:</span> {selectedTicket.requesterEmail}</p>
                      <p><span className="font-medium text-foreground">Phone:</span> {selectedTicket.requesterPhoneNumber || "Not provided"}</p>
                      <p><span className="font-medium text-foreground">Category:</span> {formatSupportTicketLabel(selectedTicket.category)}</p>
                      <p><span className="font-medium text-foreground">Assigned:</span> {selectedTicket.assignedAdminName || "Not assigned yet"}</p>
                      <p><span className="font-medium text-foreground">Tags:</span> {(selectedTicket.tags || []).join(", ") || "None"}</p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Issue Details</p>
                    <p className="mt-3 whitespace-pre-line text-sm leading-6 text-foreground">
                      {selectedTicket.description}
                    </p>
                    {selectedTicket.attachmentImageUrl && (
                      <a href={selectedTicket.attachmentImageUrl} target="_blank" rel="noopener noreferrer" className="mt-4 block">
                        <div className="relative inline-block max-w-sm rounded-xl overflow-hidden border border-primary/20 group shadow-sm bg-muted/30">
                          <img
                            src={selectedTicket.attachmentImageUrl}
                            alt="Student's attached screenshot/image"
                            className="w-full max-h-60 object-cover group-hover:brightness-90 transition-all rounded-xl"
                          />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                            <span className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-800 flex items-center gap-2">
                              <Paperclip className="h-3.5 w-3.5" />
                              View full attachment
                            </span>
                          </div>
                        </div>
                      </a>
                    )}
                  </div>

                  {selectedTicket.parentTicket && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800">Previous Ticket Reference</p>
                      <div className="mt-3 space-y-2 text-sm text-amber-950">
                        <p><span className="font-medium">Ticket:</span> {selectedTicket.parentTicket.ticketCode}</p>
                        <p><span className="font-medium">Subject:</span> {selectedTicket.parentTicket.subject}</p>
                        <p><span className="font-medium">Status:</span> {formatSupportTicketLabel(selectedTicket.parentTicket.status)}</p>
                        <p><span className="font-medium">Priority:</span> {formatSupportTicketLabel(selectedTicket.parentTicket.priority)}</p>
                        <p className="whitespace-pre-line"><span className="font-medium">Previous summary:</span> {selectedTicket.parentTicket.resolutionSummary || selectedTicket.parentTicket.description}</p>
                        {selectedTicket.followUpReason && (
                          <p className="whitespace-pre-line"><span className="font-medium">Student reply-ticket reason:</span> {selectedTicket.followUpReason}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleOpenReferencedTicket(selectedTicket.parentTicket!.id)}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                        Open Referenced Ticket
                      </button>
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-border bg-slate-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Current Response</p>
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
                        {selectedTicket.adminResponse || "No public response has been sent yet."}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Resolution Summary</p>
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-emerald-900">
                        {selectedTicket.resolutionSummary || "No final resolution recorded yet."}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-dashed border-border p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Ticket Workflow</p>
                    <div className="mt-3 grid gap-3 md:grid-cols-3">
                      {[
                        { title: "Open", text: "Created by the student and waiting for review." },
                        { title: "In Progress", text: "Happens automatically when an admin opens the ticket." },
                        { title: "Resolved / Closed", text: "Saving a resolution marks it resolved. It closes automatically after the student views it." },
                      ].map((step) => (
                        <div key={step.title} className="rounded-xl bg-muted/30 p-4">
                          <p className="text-sm font-semibold text-foreground">{step.title}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-4 text-sm text-muted-foreground">
                      Ticket chat is disabled. If the student comes back after resolution, they create a new linked reply ticket instead of continuing this one.
                    </p>
                  </div>
                </div>

                <div className="space-y-4 rounded-2xl border border-border bg-background p-5 lg:sticky lg:top-6 lg:self-start">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">Admin Action</h3>
                    <p className="text-sm text-muted-foreground">Updating this ticket also notifies the requester by email.</p>
                    {isDirty && (
                      <p className="mt-2 text-xs font-medium text-amber-700">Unsaved draft detected. Auto-refresh is paused.</p>
                    )}
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                    Status changes automatically:
                    Open {"->"} In Progress when you open the ticket.
                    Add a resolution summary {"->"} Resolved.
                    Student views the resolution {"->"} Closed.
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      Priority
                    </label>
                    <select
                      value={actionForm.priority}
                      onChange={(event) => updateActionForm((prev) => ({ ...prev, priority: event.target.value as SupportTicketPriority }))}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    >
                      {supportTicketPriorityOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                        Public Response
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleGenerateAiResponse()}
                        disabled={generating}
                        className="inline-flex items-center gap-1.5 rounded-md border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        {generating ? "Generating..." : "AI Draft Response"}
                      </button>
                    </div>
                    <textarea
                      value={actionForm.adminResponse}
                      onChange={(event) => updateActionForm((prev) => ({ ...prev, adminResponse: event.target.value }))}
                      rows={6}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                      placeholder="Explain what the admin team has checked, what is happening next, or what the student should do."
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      Resolution Summary
                    </label>
                    <textarea
                      value={actionForm.resolutionSummary}
                      onChange={(event) => updateActionForm((prev) => ({ ...prev, resolutionSummary: event.target.value }))}
                      rows={5}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                      placeholder="Record the final fix, outcome, or policy decision."
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      Tags (comma separated)
                    </label>
                    <input
                      value={actionForm.tagsCsv}
                      onChange={(event) => updateActionForm((prev) => ({ ...prev, tagsCsv: event.target.value }))}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                      placeholder="urgent, bug, payment"
                    />
                  </div>

                  <label className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 px-4 py-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={actionForm.assignToMe}
                      onChange={(event) => updateActionForm((prev) => ({ ...prev, assignToMe: event.target.checked }))}
                    />
                    Assign this ticket to me if it is still unowned.
                  </label>

                  <button
                    onClick={handleSave}
                    disabled={saving || isTicketClosed(selectedTicket)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
                    {saving ? "Saving Update..." : saveButtonLabel}
                  </button>

                  {isTicketClosed(selectedTicket) && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                      This ticket is closed and kept as reference only. If the student still needs help, they should create a linked reply ticket.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

