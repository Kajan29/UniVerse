import { useEffect, useMemo, useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { CheckCircle2, Clock, Loader2, ShieldBan, ShieldCheck, User, XCircle } from "lucide-react";
import {
  studyAreaBookingService,
  type StudyAreaAdminBookingSummary,
  type StudySeatBooking,
  type StudySeatBookingReport,
  type StudySeatBookingReportStatus,
  type RestrictedStudyAreaUser,
} from "@/services/studyAreaBookingService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const statusStyle: Record<string, { className: string; icon: React.ElementType; label: string }> = {
  pending: { className: "bg-amber-500/10 text-amber-600 border-amber-500/20", icon: Clock, label: "Pending" },
  confirmed: { className: "bg-green-500/10 text-green-500 border-green-500/20", icon: CheckCircle2, label: "Confirmed" },
  cancelled: { className: "bg-red-500/10 text-red-500 border-red-500/20", icon: XCircle, label: "Cancelled" },
};

export const BookingsPage = () => {
  const [activeTab, setActiveTab] = useState<"bookings" | "reports" | "restricted">("bookings");
  const [reportStatusFilter, setReportStatusFilter] = useState<StudySeatBookingReportStatus | "all">("pending");
  const [summary, setSummary] = useState<StudyAreaAdminBookingSummary | null>(null);
  const [bookings, setBookings] = useState<StudySeatBooking[]>([]);
  const [reports, setReports] = useState<StudySeatBookingReport[]>([]);
  const [restrictedUsers, setRestrictedUsers] = useState<RestrictedStudyAreaUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [reportActionLoadingId, setReportActionLoadingId] = useState<number | null>(null);
  const [unrestrictLoadingId, setUnrestrictLoadingId] = useState<number | null>(null);
  const [error, setError] = useState<string>("");

  // ── Restrict dialog state ──
  const [restrictDialogOpen, setRestrictDialogOpen] = useState(false);
  const [restrictReportId, setRestrictReportId] = useState<number | null>(null);
  const [restrictHours, setRestrictHours] = useState<number>(24);
  const [restrictNotes, setRestrictNotes] = useState<string>("");

  // ── Unrestrict dialog state ──
  const [unrestrictDialogOpen, setUnrestrictDialogOpen] = useState(false);
  const [unrestrictUserId, setUnrestrictUserId] = useState<number | null>(null);
  const [unrestrictNotes, setUnrestrictNotes] = useState<string>("");

  const loadSummary = async () => {
    const summaryData = await studyAreaBookingService.getAdminSummary();
    setSummary(summaryData);
  };

  const loadBookings = async () => {
    const bookingsData = await studyAreaBookingService.getAdminBookings();
    setBookings(bookingsData);
  };

  const loadReports = async () => {
    const reportsData = await studyAreaBookingService.getAdminReports(
      reportStatusFilter === "all" ? undefined : reportStatusFilter
    );
    setReports(reportsData);
  };

  const loadRestrictedUsers = async () => {
    const users = await studyAreaBookingService.getRestrictedUsers();
    setRestrictedUsers(users);
  };

  const refresh = async (target: "all" | "bookings" | "reports" | "restricted" = "all") => {
    try {
      setLoading(true);
      setError("");

      if (target === "all") {
        await Promise.all([loadSummary(), loadBookings(), loadReports(), loadRestrictedUsers()]);
      }

      if (target === "bookings") {
        await Promise.all([loadSummary(), loadBookings()]);
      }

      if (target === "reports") {
        await Promise.all([loadSummary(), loadReports()]);
      }

      if (target === "restricted") {
        await Promise.all([loadSummary(), loadRestrictedUsers()]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load study area booking data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh("all");
  }, []);

  useEffect(() => {
    if (activeTab !== "reports") {
      return;
    }

    refresh("reports");
  }, [reportStatusFilter]);

  const now = Date.now();

  const bookingRows = useMemo(() => {
    return bookings.map((booking) => {
      const start = new Date(booking.startTimeUtc);
      const end = new Date(booking.endTimeUtc);
      const activeNow = booking.status === "confirmed" && start.getTime() <= now && now < end.getTime();
      const upcoming = booking.status === "confirmed" && start.getTime() > now;

      return {
        ...booking,
        activeNow,
        upcoming,
      };
    });
  }, [bookings, now]);

  const handleStatusUpdate = async (bookingId: number, status: "confirmed" | "cancelled") => {
    try {
      setActionLoadingId(bookingId);
      const updated = await studyAreaBookingService.updateBookingStatus(bookingId, status);
      setBookings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));

      await loadSummary();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update booking status.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReviewReport = async (reportId: number, action: "dismissed" | "user-restricted") => {
    try {
      setReportActionLoadingId(reportId);

      if (action === "user-restricted") {
        // Open the restrict dialog instead of auto-submitting
        setRestrictReportId(reportId);
        setRestrictHours(24);
        setRestrictNotes("");
        setRestrictDialogOpen(true);
        return;
      }

      const payload = { action, adminNotes: "Report reviewed and dismissed by admin." };
      const updated = await studyAreaBookingService.reviewAdminReport(reportId, payload);
      setReports((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      await loadSummary();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to review report.");
    } finally {
      setReportActionLoadingId(null);
    }
  };

  const handleConfirmRestrict = async () => {
    if (restrictReportId === null) return;

    try {
      setReportActionLoadingId(restrictReportId);
      const payload = {
        action: "user-restricted" as const,
        restrictHours,
        adminNotes: restrictNotes.trim() || "Restricted due to validated study area report.",
      };

      const updated = await studyAreaBookingService.reviewAdminReport(restrictReportId, payload);
      setReports((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      await Promise.all([loadSummary(), loadRestrictedUsers()]);
      setRestrictDialogOpen(false);
      setRestrictReportId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to restrict user.");
    } finally {
      setReportActionLoadingId(null);
    }
  };

  const handleOpenUnrestrict = (userId: number) => {
    setUnrestrictUserId(userId);
    setUnrestrictNotes("");
    setUnrestrictDialogOpen(true);
  };

  const handleConfirmUnrestrict = async () => {
    if (unrestrictUserId === null) return;

    try {
      setUnrestrictLoadingId(unrestrictUserId);
      await studyAreaBookingService.unrestrictUser(
        unrestrictUserId,
        unrestrictNotes.trim() || undefined
      );
      setRestrictedUsers((prev) => prev.filter((u) => u.userId !== unrestrictUserId));
      await loadSummary();
      setUnrestrictDialogOpen(false);
      setUnrestrictUserId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to unrestrict user.");
    } finally {
      setUnrestrictLoadingId(null);
    }
  };

  const formatReason = (value: string): string => {
    return value
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">Study Area Booking Management</h1>
          <p className="text-sm mt-0.5 text-muted-foreground">Track and manage room chair bookings made by students.</p>
        </div>
        <button
          onClick={() => refresh(activeTab)}
          className="px-3 py-2 rounded-lg border border-border text-sm text-muted-foreground hover:bg-muted"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-700 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Total Bookings", value: summary?.totalBookings ?? 0, color: "text-primary" },
          { label: "Upcoming", value: summary?.upcomingBookings ?? 0, color: "text-blue-500" },
          { label: "Active Now", value: summary?.activeNowBookings ?? 0, color: "text-green-500" },
          { label: "Cancelled", value: summary?.cancelledBookings ?? 0, color: "text-red-500" },
          { label: "Pending Reports", value: summary?.pendingReportsCount ?? 0, color: "text-amber-600" },
          { label: "Restricted Users", value: restrictedUsers.length, color: "text-orange-500" },
        ].map((item) => (
          <div key={item.label} className="rounded-xl p-4 shadow-card bg-card border border-border">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-2 inline-flex gap-2">
        <button
          onClick={() => setActiveTab("bookings")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium ${activeTab === "bookings" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
        >
          Bookings
        </button>
        <button
          onClick={() => setActiveTab("reports")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium ${activeTab === "reports" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
        >
          Reports
        </button>
        <button
          onClick={() => { setActiveTab("restricted"); refresh("restricted"); }}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium ${activeTab === "restricted" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
        >
          Restricted Users{restrictedUsers.length > 0 && (
            <span className="ml-1.5 text-[10px] bg-orange-500 text-white rounded-full px-1.5 py-0.5">{restrictedUsers.length}</span>
          )}
        </button>
      </div>

      {activeTab === "bookings" && (
      <div className="rounded-2xl shadow-card bg-card border border-border">
        <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold text-foreground">Recent Study Seat Bookings</h3>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>

        {/* Mobile card view */}
        <div className="sm:hidden divide-y divide-border">
          {bookingRows.length === 0 && !loading && (
            <div className="px-5 py-8 text-sm text-center text-muted-foreground">No bookings yet.</div>
          )}
          {bookingRows.map((booking) => {
            const mappedStatus = statusStyle[booking.status] ?? statusStyle.pending;
            const Icon = mappedStatus.icon;
            const start = new Date(booking.startTimeUtc);
            const end = new Date(booking.endTimeUtc);
            return (
              <div key={booking.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-muted-foreground">BK-{booking.id}</span>
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg border ${mappedStatus.className}`}>
                    <Icon size={11} />
                    {booking.activeNow ? "Active Now" : booking.upcoming ? "Upcoming" : mappedStatus.label}
                  </span>
                </div>
                <div className="text-sm font-medium text-foreground">{booking.roomName}</div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <User size={11} /> {booking.bookedByName} · {booking.chairLabel}
                </div>
                <div className="text-xs text-muted-foreground">
                  {format(start, "PP")} · {format(start, "p")} - {format(end, "p")}
                </div>
                <div className="flex gap-1.5 pt-1">
                  <button
                    onClick={() => handleStatusUpdate(booking.id, "confirmed")}
                    disabled={actionLoadingId === booking.id || booking.status === "confirmed"}
                    className="px-2.5 py-1 rounded-lg bg-green-500/10 hover:bg-green-500 text-green-500 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(booking.id, "cancelled")}
                    disabled={actionLoadingId === booking.id || booking.status === "cancelled"}
                    className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop table view */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                {["ID", "Room", "Student", "Chair", "Date & Time", "Status", "Actions"].map((header) => (
                  <th key={header} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider first:pl-5 text-muted-foreground">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookingRows.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-sm text-center text-muted-foreground">
                    No bookings yet.
                  </td>
                </tr>
              )}

              {bookingRows.map((booking, index) => {
                const mappedStatus = statusStyle[booking.status] ?? statusStyle.pending;
                const Icon = mappedStatus.icon;
                const start = new Date(booking.startTimeUtc);
                const end = new Date(booking.endTimeUtc);

                return (
                  <tr key={booking.id} className={index < bookingRows.length - 1 ? "border-b border-border" : ""}>
                    <td className="pl-5 pr-4 py-3.5 text-xs font-mono text-muted-foreground">BK-{booking.id}</td>
                    <td className="px-4 py-3.5 text-sm text-foreground font-medium">{booking.roomName}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-sm text-foreground">
                        <User size={12} className="text-muted-foreground" />
                        {booking.bookedByName}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{booking.chairLabel}</td>
                    <td className="px-4 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                      <div className="font-medium text-foreground">{format(start, "PP")}</div>
                      <div className="text-xs mt-0.5 flex items-center gap-1"><Clock size={11} />{format(start, "p")} - {format(end, "p")}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${mappedStatus.className}`}>
                        <Icon size={11} />
                        {booking.activeNow ? "Active Now" : booking.upcoming ? "Upcoming" : mappedStatus.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleStatusUpdate(booking.id, "confirmed")}
                          disabled={actionLoadingId === booking.id || booking.status === "confirmed"}
                          className="px-2 py-1 rounded-lg bg-green-500/10 hover:bg-green-500 text-green-500 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(booking.id, "cancelled")}
                          disabled={actionLoadingId === booking.id || booking.status === "cancelled"}
                          className="px-2 py-1 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {activeTab === "reports" && (
      <div className="rounded-2xl shadow-card bg-card border border-border">
        <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between gap-3">
          <h3 className="font-semibold text-foreground">Study Area Reports</h3>
          <div className="flex items-center gap-2">
            <select
              value={reportStatusFilter}
              onChange={(event) => setReportStatusFilter(event.target.value as StudySeatBookingReportStatus | "all")}
              className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
            </select>
            {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          </div>
        </div>

        {/* Mobile card view */}
        <div className="sm:hidden divide-y divide-border">
          {reports.length === 0 && !loading && (
            <div className="px-5 py-8 text-sm text-center text-muted-foreground">No reports found.</div>
          )}
          {reports.map((report) => (
            <div key={report.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-muted-foreground">RP-{report.id}</span>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg border ${report.status === "pending" ? "bg-amber-500/10 text-amber-700 border-amber-500/20" : "bg-slate-500/10 text-slate-700 border-slate-500/20"}`}>
                  {report.status === "pending" ? "Pending" : "Reviewed"}
                </span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Reporter:</span>{" "}
                <span className="font-medium text-foreground">{report.reportedByName}</span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Reported:</span>{" "}
                <span className="font-medium text-foreground">{report.reportedUserName}</span>
              </div>
              <div className="text-xs text-muted-foreground">
                {report.roomName} · {report.chairLabel} · {formatReason(report.reason)}
              </div>
              <div className="text-xs text-muted-foreground">{format(new Date(report.createdAtUtc), "PP p")}</div>
              {report.status === "pending" && (
                <div className="flex gap-1.5 pt-1">
                  <button
                    onClick={() => handleReviewReport(report.id, "dismissed")}
                    disabled={reportActionLoadingId === report.id}
                    className="px-2.5 py-1 rounded-lg bg-slate-500/10 hover:bg-slate-500 text-slate-700 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={() => handleReviewReport(report.id, "user-restricted")}
                    disabled={reportActionLoadingId === report.id}
                    className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-600 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                  >
                    <ShieldBan size={11} /> Restrict
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Desktop table view */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                {["Report ID", "Reporter", "Reported User", "Room / Chair", "Reason", "Status", "Created", "Actions"].map((header) => (
                  <th key={header} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider first:pl-5 text-muted-foreground">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 && !loading && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-sm text-center text-muted-foreground">
                    No reports found.
                  </td>
                </tr>
              )}

              {reports.map((report, index) => (
                <tr key={report.id} className={index < reports.length - 1 ? "border-b border-border" : ""}>
                  <td className="pl-5 pr-4 py-3.5 text-xs font-mono text-muted-foreground">RP-{report.id}</td>
                  <td className="px-4 py-3.5 text-sm text-foreground">
                    <div className="font-medium">{report.reportedByName}</div>
                    <div className="text-xs text-muted-foreground">User #{report.reportedByUserId}</div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-foreground">
                    <div className="font-medium">{report.reportedUserName}</div>
                    <div className="text-xs text-muted-foreground">User #{report.reportedUserId}</div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-foreground">
                    <div className="font-medium">{report.roomName}</div>
                    <div className="text-xs text-muted-foreground">{report.chairLabel}</div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-foreground">
                    <div className="font-medium">{formatReason(report.reason)}</div>
                    {report.details && <div className="text-xs text-muted-foreground mt-0.5">{report.details}</div>}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${report.status === "pending" ? "bg-amber-500/10 text-amber-700 border-amber-500/20" : "bg-slate-500/10 text-slate-700 border-slate-500/20"}`}>
                      {report.status === "pending" ? "Pending" : "Reviewed"}
                    </span>
                    {report.adminAction && (
                      <div className="text-[11px] text-muted-foreground mt-1">{formatReason(report.adminAction)}</div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                    {format(new Date(report.createdAtUtc), "PP p")}
                  </td>
                  <td className="px-4 py-3.5">
                    {report.status === "pending" ? (
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleReviewReport(report.id, "dismissed")}
                          disabled={reportActionLoadingId === report.id}
                          className="px-2 py-1 rounded-lg bg-slate-500/10 hover:bg-slate-500 text-slate-700 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={() => handleReviewReport(report.id, "user-restricted")}
                          disabled={reportActionLoadingId === report.id}
                          className="px-2 py-1 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-600 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                        >
                          <ShieldBan size={11} /> Restrict User
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">Reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {activeTab === "restricted" && (
      <div className="rounded-2xl shadow-card bg-card border border-border">
        <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground">Restricted Users</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Users currently blocked from booking study area seats.</p>
          </div>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>

        {/* Mobile card view */}
        <div className="sm:hidden divide-y divide-border">
          {restrictedUsers.length === 0 && !loading && (
            <div className="px-5 py-8 text-sm text-center text-muted-foreground">No restricted users.</div>
          )}
          {restrictedUsers.map((user) => {
            const until = user.restrictedUntilUtc ? new Date(user.restrictedUntilUtc) : null;
            return (
              <div key={user.userId} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-muted-foreground">User #{user.userId}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg border bg-red-500/10 text-red-600 border-red-500/20">
                    <ShieldBan size={11} /> Restricted
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <User size={12} className="text-muted-foreground" /> {user.fullName}
                </div>
                <div className="text-xs text-muted-foreground">{user.email}</div>
                {user.studentId && <div className="text-xs text-muted-foreground">Student ID: {user.studentId}</div>}
                {user.restrictionReason && (
                  <div className="text-xs"><span className="text-muted-foreground">Reason: </span><span className="text-foreground">{formatReason(user.restrictionReason)}</span></div>
                )}
                {until && (
                  <div className="text-xs text-muted-foreground">
                    Until: {format(until, "PP p")} ({formatDistanceToNow(until, { addSuffix: true })})
                  </div>
                )}
                <div className="pt-1">
                  <button
                    onClick={() => handleOpenUnrestrict(user.userId)}
                    disabled={unrestrictLoadingId === user.userId}
                    className="px-2.5 py-1 rounded-lg bg-green-500/10 hover:bg-green-500 text-green-600 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                  >
                    <ShieldCheck size={11} /> Unrestrict
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop table view */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                {["User", "Email", "Student ID", "Reason", "Restricted Until", "Actions"].map((header) => (
                  <th key={header} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider first:pl-5 text-muted-foreground">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {restrictedUsers.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-sm text-center text-muted-foreground">
                    No restricted users.
                  </td>
                </tr>
              )}

              {restrictedUsers.map((user, index) => {
                const until = user.restrictedUntilUtc ? new Date(user.restrictedUntilUtc) : null;
                return (
                  <tr key={user.userId} className={index < restrictedUsers.length - 1 ? "border-b border-border" : ""}>
                    <td className="pl-5 pr-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                        <User size={12} className="text-muted-foreground" />
                        {user.fullName}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">User #{user.userId}</div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{user.email}</td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{user.studentId ?? "—"}</td>
                    <td className="px-4 py-3.5 text-sm text-foreground">
                      {user.restrictionReason ? formatReason(user.restrictionReason) : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                      {until ? (
                        <div>
                          <div className="font-medium text-foreground">{format(until, "PP")}</div>
                          <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                            <Clock size={11} />{format(until, "p")} · {formatDistanceToNow(until, { addSuffix: true })}
                          </div>
                        </div>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => handleOpenUnrestrict(user.userId)}
                        disabled={unrestrictLoadingId === user.userId}
                        className="px-2.5 py-1 rounded-lg bg-green-500/10 hover:bg-green-500 text-green-600 hover:text-white text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                      >
                        {unrestrictLoadingId === user.userId ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <ShieldCheck size={11} />
                        )}
                        Unrestrict
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* ── Restrict User Dialog ── */}
      <Dialog open={restrictDialogOpen} onOpenChange={(open) => { if (!open) { setRestrictDialogOpen(false); setReportActionLoadingId(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldBan size={18} className="text-red-500" />
              Restrict User
            </DialogTitle>
            <DialogDescription>
              {(() => {
                const target = reports.find((r) => r.id === restrictReportId);
                return target
                  ? `Block ${target.reportedUserName} (User #${target.reportedUserId}) from booking study area seats.`
                  : "Block this user from booking study area seats.";
              })()}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <div>
              <label className="text-xs font-semibold text-foreground mb-1.5 block">Restriction Duration</label>
              <select
                value={restrictHours}
                onChange={(e) => setRestrictHours(Number(e.target.value))}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground"
              >
                <option value={6}>6 hours</option>
                <option value={12}>12 hours</option>
                <option value={24}>24 hours (1 day)</option>
                <option value={48}>48 hours (2 days)</option>
                <option value={72}>72 hours (3 days)</option>
                <option value={168}>1 week</option>
                <option value={336}>2 weeks</option>
                <option value={720}>30 days</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1.5 block">Reason / Admin Notes</label>
              <textarea
                value={restrictNotes}
                onChange={(e) => setRestrictNotes(e.target.value)}
                rows={3}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground resize-none"
                placeholder="Explain why this user is being restricted..."
              />
            </div>

            <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
              <p className="text-xs text-amber-700 leading-relaxed">
                The user will receive a <strong>real-time notification</strong> and an <strong>email</strong> with
                the restriction reason. The notification will guide them to visit <strong>Contact Us</strong> and raise
                a support ticket if they believe this is a mistake.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => { setRestrictDialogOpen(false); setReportActionLoadingId(null); }}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmRestrict}
                disabled={reportActionLoadingId !== null}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {reportActionLoadingId !== null ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Restricting...
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <ShieldBan size={14} /> Confirm Restriction
                  </span>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Unrestrict User Dialog ── */}
      <Dialog open={unrestrictDialogOpen} onOpenChange={(open) => { if (!open) { setUnrestrictDialogOpen(false); setUnrestrictLoadingId(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-green-500" />
              Unrestrict User
            </DialogTitle>
            <DialogDescription>
              {(() => {
                const target = restrictedUsers.find((u) => u.userId === unrestrictUserId);
                return target
                  ? `Remove the booking restriction for ${target.fullName} (${target.email}).`
                  : "Remove the booking restriction for this user.";
              })()}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            {(() => {
              const target = restrictedUsers.find((u) => u.userId === unrestrictUserId);
              if (!target) return null;
              const until = target.restrictedUntilUtc ? new Date(target.restrictedUntilUtc) : null;
              return (
                <div className="rounded-lg border border-border bg-muted/50 p-3 space-y-1.5">
                  <div className="text-xs"><span className="text-muted-foreground">User: </span><span className="font-medium text-foreground">{target.fullName}</span></div>
                  {target.restrictionReason && (
                    <div className="text-xs"><span className="text-muted-foreground">Reason: </span><span className="text-foreground">{formatReason(target.restrictionReason)}</span></div>
                  )}
                  {until && (
                    <div className="text-xs"><span className="text-muted-foreground">Restricted until: </span><span className="text-foreground">{format(until, "PP p")}</span></div>
                  )}
                </div>
              );
            })()}

            <div>
              <label className="text-xs font-semibold text-foreground mb-1.5 block">Admin Notes (optional)</label>
              <textarea
                value={unrestrictNotes}
                onChange={(e) => setUnrestrictNotes(e.target.value)}
                rows={3}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground resize-none"
                placeholder="Optional note explaining why the restriction is being removed..."
              />
            </div>

            <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-3">
              <p className="text-xs text-green-700 leading-relaxed">
                The user will receive a <strong>real-time notification</strong> and an <strong>email</strong> confirming
                their study area booking access has been restored.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => { setUnrestrictDialogOpen(false); setUnrestrictLoadingId(null); }}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmUnrestrict}
                disabled={unrestrictLoadingId !== null}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {unrestrictLoadingId !== null ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Unrestricting...
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck size={14} /> Confirm Unrestrict
                  </span>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
