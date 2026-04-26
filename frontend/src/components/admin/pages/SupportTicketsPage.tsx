import { useCallback, useEffect, useMemo, useState } from "react";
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
  getSupportTicketCreatedNotificationData,
  realtimeNotificationService,
  type SupportTicketCreatedNotificationData,
} from "@/services/realtimeNotificationService";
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

const matchesLiveTicketFilters = (
  ticket: SupportTicketCreatedNotificationData,
  filters: {
    status: string;
    priority: string;
    category: string;
    tag: string;
    search: string;
  },
) => {
  if (filters.search.trim() || filters.tag.trim()) {
    return false;
  }

  if (filters.status !== "all" && ticket.status !== filters.status) {
    return false;
  }

  if (filters.priority !== "all" && ticket.priority !== filters.priority) {
    return false;
  }

  if (filters.category !== "all" && ticket.category !== filters.category) {
    return false;
  }

  return true;
};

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
  const [pendingLiveRefreshCount, setPendingLiveRefreshCount] = useState(0);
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

  const mergeTicketIntoList = useCallback((incoming: SupportTicket) => {
    setTickets((prev) => {
      const exists = prev.some((ticket) => ticket.id === incoming.id);
      const next = exists
        ? prev.map((ticket) => (ticket.id === incoming.id ? incoming : ticket))
        : [incoming, ...prev];
      return sortTicketsByUpdatedAt(next);
    });
  }, []);

  const loadData = useCallback(async () => {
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
      setPendingLiveRefreshCount(0);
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
  }, [filters.category, filters.priority, filters.search, filters.status, filters.tag]);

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
  }, [loadData, isDirty]);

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

  useEffect(() => {
    const unsubscribe = realtimeNotificationService.subscribe((notification) => {
      const ticketData = getSupportTicketCreatedNotificationData(notification);
      if (!ticketData) {
        return;
      }

      const refreshSummaryCards = async () => {
        const [summaryResult, analyticsResult] = await Promise.allSettled([
          supportTicketService.getAdminSummary(),
          supportTicketService.getAdminAnalytics(),
        ]);

        if (summaryResult.status === "fulfilled") {
          setSummary(summaryResult.value);
        }

        if (analyticsResult.status === "fulfilled") {
          setAnalytics(analyticsResult.value);
        }

        setLastSyncedAt(new Date());
      };

      void refreshSummaryCards();

      if (isDirty || !matchesLiveTicketFilters(ticketData, filters)) {
        setPendingLiveRefreshCount((count) => count + 1);
        return;
      }

      void supportTicketService.getAdminTicket(ticketData.id)
        .then((freshTicket) => {
          mergeTicketIntoList(freshTicket);
          setSelectedId((current) => current ?? freshTicket.id);
        })
        .catch(() => {
          setPendingLiveRefreshCount((count) => count + 1);
        });
    });

    return unsubscribe;
  }, [filters, isDirty, mergeTicketIntoList]);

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

      {pendingLiveRefreshCount > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {pendingLiveRefreshCount} new ticket{pendingLiveRefreshCount === 1 ? "" : "s"} arrived while you were editing or filtering the queue.
          </p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center justify-center rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            Refresh queue
          </button>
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
        <form
          onSubmit={handleSearchSubmit}
          className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.35fr),repeat(3,minmax(0,0.82fr)),minmax(0,0.82fr),auto]"
        >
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

      <div className="grid gap-5 xl:grid-cols-[minmax(250px,0.72fr),minmax(0,1.58fr)] xl:items-start">
        <div className="rounded-2xl border border-border bg-card shadow-card xl:flex xl:h-[calc(100vh-15rem)] xl:flex-col xl:overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="font-semibold text-foreground">Incoming Queue</h2>
              <p className="text-xs text-muted-foreground">
                {tickets.length} ticket{tickets.length === 1 ? "" : "s"} ready to review.
              </p>
            </div>
            {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>

          <div className="max-h-[720px] overflow-y-auto xl:flex-1 xl:max-h-none">
            {!loading && tickets.length === 0 && (
              <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                No tickets matched your current filters.
              </div>
            )}

            {tickets.map((ticket) => (
              <button
                key={ticket.id}
                onClick={() => setSelectedId(ticket.id)}
                className={`w-full border-b border-border px-4 py-3.5 text-left transition-colors last:border-b-0 ${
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
                <h3 className="mt-2 text-sm font-semibold leading-5 text-foreground xl:line-clamp-2">{ticket.subject}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground xl:line-clamp-1">{ticket.description}</p>
                <div className="mt-2 hidden flex-wrap gap-1 2xl:flex">
                  {(ticket.tags || []).slice(0, 3).map((tag) => (
                    <span key={`${ticket.id}-${tag}`} className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">#{tag}</span>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{ticket.requesterName}</span>
                  <span>{format(new Date(ticket.updatedAtUtc), "MMM d, p")}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card shadow-card xl:h-[calc(100vh-15rem)] xl:overflow-hidden">
          {!selectedTicket ? (
            <div className="flex h-full min-h-[420px] items-center justify-center px-6 text-center text-sm text-muted-foreground">
              Select a support ticket from the queue to inspect it and send an update.
            </div>
          ) : (
            <div className="flex h-full flex-col xl:overflow-hidden">
              <div className="shrink-0 border-b border-border px-4 py-5 sm:px-6">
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

              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div className="space-y-5">
                  <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.08fr),minmax(320px,0.92fr)]">
                    <div className="space-y-5">
                      <div className="rounded-2xl border border-border bg-background p-5 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Issue Details</p>
                        <p className="mt-3 whitespace-pre-line text-base leading-7 text-foreground">
                          {selectedTicket.description}
                        </p>
                        {selectedTicket.attachmentImageUrl && (
                          <a href={selectedTicket.attachmentImageUrl} target="_blank" rel="noopener noreferrer" className="mt-4 block">
                            <div className="relative inline-block max-w-sm overflow-hidden rounded-xl border border-primary/20 bg-muted/30 shadow-sm group">
                              <img
                                src={selectedTicket.attachmentImageUrl}
                                alt="Student's attached screenshot/image"
                                className="max-h-60 w-full rounded-xl object-cover transition-all group-hover:brightness-90"
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100">
                                <span className="flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-800">
                                  <Paperclip className="h-3.5 w-3.5" />
                                  View full attachment
                                </span>
                              </div>
                            </div>
                          </a>
                        )}
                      </div>

                      <div className="rounded-2xl bg-muted/30 p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Requester</p>
                            <p className="mt-2 text-sm text-muted-foreground">
                              Student contact details and current case ownership.
                            </p>
                          </div>
                          <div className="rounded-full bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                            Assigned: {selectedTicket.assignedAdminName || "Not assigned"}
                          </div>
                        </div>
                        <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                          <p><span className="font-medium text-foreground">Name:</span> {selectedTicket.requesterName}</p>
                          <p><span className="font-medium text-foreground">Email:</span> {selectedTicket.requesterEmail}</p>
                          <p><span className="font-medium text-foreground">Phone:</span> {selectedTicket.requesterPhoneNumber || "Not provided"}</p>
                          <p><span className="font-medium text-foreground">Category:</span> {formatSupportTicketLabel(selectedTicket.category)}</p>
                          <p className="md:col-span-2"><span className="font-medium text-foreground">Tags:</span> {(selectedTicket.tags || []).join(", ") || "None"}</p>
                        </div>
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
                    </div>

                    <div className="space-y-5">
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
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

                      {isTicketClosed(selectedTicket) ? (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                            Closed Ticket
                          </p>
                          <p className="mt-3 text-sm leading-6 text-slate-700">
                            This ticket is closed and kept as reference only. If the student still needs help, they should create a linked reply ticket.
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-border bg-background p-5 shadow-sm">
                          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                                Resolve Or Reply
                              </p>
                              <p className="mt-2 text-sm text-muted-foreground">
                                After reviewing the issue, send an update or record the final resolution.
                              </p>
                            </div>
                            {isDirty && (
                              <div className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                                Unsaved draft detected. Auto-refresh is paused.
                              </div>
                            )}
                          </div>

                          <div className="mt-5 grid gap-4 md:grid-cols-2">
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
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                                Tags
                              </label>
                              <input
                                value={actionForm.tagsCsv}
                                onChange={(event) => updateActionForm((prev) => ({ ...prev, tagsCsv: event.target.value }))}
                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                                placeholder="urgent, bug, payment"
                              />
                            </div>
                          </div>

                          <div className="mt-4 space-y-4">
                            <div className="rounded-2xl border border-violet-100 bg-violet-50/40 p-4">
                              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                <div className="min-w-0">
                                  <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                                    Public Response
                                  </label>
                                  <p className="mt-2 text-sm text-muted-foreground">
                                    Share the current admin update in student-friendly language.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleGenerateAiResponse()}
                                  disabled={generating}
                                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                                  {generating ? "Generating..." : "AI Draft Response"}
                                </button>
                              </div>
                              <textarea
                                value={actionForm.adminResponse}
                                onChange={(event) => updateActionForm((prev) => ({ ...prev, adminResponse: event.target.value }))}
                                rows={6}
                                className="mt-4 min-h-[170px] w-full resize-y rounded-xl border border-input bg-background px-3 py-3 text-sm text-foreground"
                                placeholder="Explain what the admin team has checked, what is happening next, or what the student should do."
                              />
                            </div>

                            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                              <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">
                                Resolution Summary
                              </label>
                              <p className="mt-2 text-sm text-emerald-900/80">
                                Record the final fix, outcome, or policy decision for future reference.
                              </p>
                              <textarea
                                value={actionForm.resolutionSummary}
                                onChange={(event) => updateActionForm((prev) => ({ ...prev, resolutionSummary: event.target.value }))}
                                rows={5}
                                className="mt-4 min-h-[150px] w-full resize-y rounded-xl border border-emerald-200 bg-white px-3 py-3 text-sm text-foreground"
                                placeholder="Record the final fix, outcome, or policy decision."
                              />
                            </div>
                          </div>

                          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                            <button
                              onClick={handleSave}
                              disabled={saving}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-60 sm:w-auto sm:min-w-[220px]"
                            >
                              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
                              {saving ? "Saving Update..." : saveButtonLabel}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

