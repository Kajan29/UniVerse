using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public static class SupportTicketCategories
{
    public const string EventManagement = "event-management";
    public const string SportsBooking = "sports-booking";
    public const string SportsCity = "sports-city";
    public const string SportsCouncil = "sports-council";
    public const string SportsHub = "sports-hub";
    public const string TeamManagement = "team-management";
    public const string MediaClub = "media-club";
    public const string StudyAreaSupport = "study-area";
    public const string AccountAccessSupport = "account-access";

    public const string TechnicalIssue = "technical-issue";
    public const string PaymentIssue = "payment-issue";
    public const string AcademicSupport = "course-issue";
    public const string AccountProblem = "account-problem"; // Legacy alias.

    public const string TechnicalSupport = "technical-support"; // Legacy alias.
    public const string AccountAccess = "account-access"; // Legacy alias.
    public const string StudyArea = "study-area"; // Legacy alias.
    public const string Events = "events"; // Legacy alias.
    public const string Sports = "sports"; // Legacy alias.
    public const string ClubManagement = "club-management"; // Legacy alias.
    public const string GeneralInquiry = "general-inquiry";

    public static readonly string[] All =
    {
        EventManagement,
        SportsBooking,
        SportsCity,
        SportsCouncil,
        SportsHub,
        TeamManagement,
        MediaClub,
        StudyAreaSupport,
        AccountAccessSupport,
        TechnicalIssue,
        PaymentIssue,
        AcademicSupport,
        AccountProblem,
        TechnicalSupport,
        AccountAccess,
        StudyArea,
        Events,
        Sports,
        ClubManagement,
        GeneralInquiry,
    };

    public static bool IsValid(string value) => All.Contains(value);
}

public static class SupportTicketPriorities
{
    public const string Low = "low";
    public const string Medium = "medium";
    public const string High = "high";
    public const string Urgent = "urgent";

    public static readonly string[] All = { Low, Medium, High, Urgent };

    public static bool IsValid(string value) => All.Contains(value);
}

public static class SupportTicketStatuses
{
    public const string Open = "open";
    public const string InProgress = "in-progress";
    public const string Resolved = "resolved";
    public const string Closed = "closed";
    public const string Escalated = "escalated";

    public static readonly string[] All = { Open, InProgress, Resolved, Closed, Escalated };

    public static bool IsValid(string value) => All.Contains(value);
}

public static class SupportTicketMessageSenders
{
    public const string Student = "student";
    public const string Admin = "admin";
    public const string System = "system";

    public static readonly string[] All = { Student, Admin, System };

    public static bool IsValid(string value) => All.Contains(value);
}

public class SupportTicket
{
    public int Id { get; set; }
    public string TicketCode { get; set; } = string.Empty;

    public int? UserId { get; set; }
    public User? User { get; set; }

    public int? ParentTicketId { get; set; }
    public SupportTicket? ParentTicket { get; set; }

    public string RequesterName { get; set; } = string.Empty;
    public string RequesterEmail { get; set; } = string.Empty;
    public string? RequesterPhoneNumber { get; set; }

    public string Subject { get; set; } = string.Empty;
    public string Category { get; set; } = SupportTicketCategories.GeneralInquiry;
    public string Priority { get; set; } = SupportTicketPriorities.Medium;
    public string Description { get; set; } = string.Empty;
    public string? AttachmentImageUrl { get; set; }
    public string? AttachmentImagePublicId { get; set; }
    public string Status { get; set; } = SupportTicketStatuses.Open;
    public string Source { get; set; } = "contact-page";
    public string TriageReason { get; set; } = string.Empty;
    public DateTime? SlaDueAtUtc { get; set; }
    public bool IsEscalated { get; set; }
    public DateTime? EscalatedAtUtc { get; set; }
    public string TagsCsv { get; set; } = string.Empty;

    public string? AdminResponse { get; set; }
    public string? ResolutionSummary { get; set; }
    public string? FollowUpReason { get; set; }

    public int? AssignedAdminId { get; set; }
    public Admin? AssignedAdmin { get; set; }
    public DateTime? AssignedAtUtc { get; set; }

    public int? UpdatedByAdminId { get; set; }
    public Admin? UpdatedByAdmin { get; set; }
    public DateTime? FirstRespondedAtUtc { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public DateTime? ClosedAtUtc { get; set; }
    public DateTime? ReopenedAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public ICollection<SupportTicketMessage> Messages { get; set; } = new List<SupportTicketMessage>();
    public ICollection<SupportTicket> FollowUpTickets { get; set; } = new List<SupportTicket>();
}

public class SupportTicketMessage
{
    public int Id { get; set; }
    public int TicketId { get; set; }
    public SupportTicket? Ticket { get; set; }

    public int? UserId { get; set; }
    public User? User { get; set; }

    public int? AdminId { get; set; }
    public Admin? Admin { get; set; }

    public string SenderType { get; set; } = SupportTicketMessageSenders.System;
    public string SenderName { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string? AttachmentImageUrl { get; set; }
    public string? AttachmentImagePublicId { get; set; }
    public bool IsInternalNote { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
