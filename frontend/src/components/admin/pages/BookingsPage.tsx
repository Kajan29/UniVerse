import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { CheckCircle2, Clock, Loader2, ShieldBan, User, XCircle } from "lucide-react";
import {
  studyAreaBookingService,
  type StudyAreaAdminBookingSummary,
  type StudySeatBooking,
  type StudySeatBookingReport,
  type StudySeatBookingReportStatus,
} from "@/services/studyAreaBookingService";

const statusStyle: Record<string, { className: string; icon: React.ElementType; label: string }> = {
  confirmed: { className: "bg-green-500/10 text-green-500 border-green-500/20", icon: CheckCircle2, label: "Confirmed" },
  cancelled: { className: "bg-red-500/10 text-red-500 border-red-500/20", icon: XCircle, label: "Cancelled" },
};

export const BookingsPage = () => {
  const [activeTab, setActiveTab] = useState<"bookings" | "reports">("bookings");
  const [reportStatusFilter, setReportStatusFilter] = useState<StudySeatBookingReportStatus | "all">("pending");
  const [summary, setSummary] = useState<StudyAreaAdminBookingSummary | null>(null);
  const [bookings, setBookings] = useState<StudySeatBooking[]>([]);
  const [reports, setReports] = useState<StudySeatBookingReport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [reportActionLoadingId, setReportActionLoadingId] = useState<number | null>(null);
  const [error, setError] = useState<string>("");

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

  const refresh = async (target: "all" | "bookings" | "reports" = "all") => {
    try {
      setLoading(true);
      setError("");

      if (target === "all") {
        await Promise.all([loadSummary(), loadBookings(), loadReports()]);
      }

      if (target === "bookings") {
        await Promise.all([loadSummary(), loadBookings()]);
      }

      if (target === "reports") {
        await Promise.all([loadSummary(), loadReports()]);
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
      const payload = action === "user-restricted"
        ? { action, restrictHours: 48, adminNotes: "Restricted due to validated study area report." }
        : { action, adminNotes: "Report reviewed and dismissed by admin." };

      const updated = await studyAreaBookingService.reviewAdminReport(reportId, payload);
      setReports((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      await loadSummary();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to review report.");
    } finally {
      setReportActionLoadingId(null);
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Study Area Booking Management</h1>
          <p className="text-sm mt-0.5 text-muted-foreground">Track and manage room chair bookings made by students.</p>
        </div>
        <button
          onClick={() => refresh(activeTab === "bookings" ? "bookings" : "reports")}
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

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total Bookings", value: summary?.totalBookings ?? 0, color: "text-primary" },
          { label: "Upcoming", value: summary?.upcomingBookings ?? 0, color: "text-blue-500" },
          { label: "Active Now", value: summary?.activeNowBookings ?? 0, color: "text-green-500" },
          { label: "Cancelled", value: summary?.cancelledBookings ?? 0, color: "text-red-500" },
          { label: "Pending Reports", value: summary?.pendingReportsCount ?? 0, color: "text-amber-600" },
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
      </div>

      {activeTab === "bookings" && (
      <div className="rounded-2xl shadow-card bg-card border border-border">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold text-foreground">Recent Study Seat Bookings</h3>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>
        <div className="overflow-x-auto">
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
                const mappedStatus = statusStyle[booking.status] ?? statusStyle.confirmed;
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
        <div className="p-5 border-b border-border flex items-center justify-between gap-3">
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

        <div className="overflow-x-auto">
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
    </div>
  );
};
