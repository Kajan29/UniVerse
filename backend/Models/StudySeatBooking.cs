using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public static class StudySeatBookingStatus
{
    public const string Pending = "pending";
    public const string Confirmed = "confirmed";
    public const string Cancelled = "cancelled";
}

public static class StudySeatBookingReportReason
{
    public const string UserNotPresent = "user-not-present";
    public const string UserDisruptive = "user-disruptive";
    public const string OtherBookingIssue = "other-booking-issue";
}

public static class StudySeatBookingReportStatus
{
    public const string Pending = "pending";
    public const string Reviewed = "reviewed";
}

public static class StudySeatBookingReportAdminAction
{
    public const string Dismissed = "dismissed";
    public const string UserRestricted = "user-restricted";
}

public class StudySeatBooking
{
    public int Id { get; set; }
    public int StudyRoomLayoutId { get; set; }
    public StudyRoomLayout? StudyRoomLayout { get; set; }

    public int BookedByUserId { get; set; }
    public User? BookedByUser { get; set; }

    public string ChairId { get; set; } = string.Empty;
    public string ChairLabel { get; set; } = string.Empty;
    public DateTime StartTimeUtc { get; set; }
    public DateTime EndTimeUtc { get; set; }
    public string Status { get; set; } = StudySeatBookingStatus.Pending;
    public DateTime CreatedAtUtc { get; set; }

    public ICollection<StudySeatBookingReport> Reports { get; set; } = new List<StudySeatBookingReport>();
}

public class StudySeatBookingReport
{
    public int Id { get; set; }

    public int BookingId { get; set; }
    public StudySeatBooking? Booking { get; set; }

    public int ReportedByUserId { get; set; }
    public User? ReportedByUser { get; set; }

    public string Reason { get; set; } = StudySeatBookingReportReason.OtherBookingIssue;
    public string? Details { get; set; }
    public string Status { get; set; } = StudySeatBookingReportStatus.Pending;
    public string? AdminAction { get; set; }
    public string? AdminNotes { get; set; }
    public int? ReviewedByAdminId { get; set; }
    public DateTime? ReviewedAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}
