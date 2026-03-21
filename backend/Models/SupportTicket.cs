using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public static class SupportTicketCategories
{
    public const string TechnicalSupport = "technical-support";
    public const string AccountAccess = "account-access";
    public const string StudyArea = "study-area";
    public const string Events = "events";
    public const string Sports = "sports";
    public const string ClubManagement = "club-management";
    public const string GeneralInquiry = "general-inquiry";

    public static readonly string[] All =
    {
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

    public static readonly string[] All = { Open, InProgress, Resolved, Closed };

    public static bool IsValid(string value) => All.Contains(value);
}

public class SupportTicket
{
    public int Id { get; set; }
    public string TicketCode { get; set; } = string.Empty;

    public int? UserId { get; set; }
    public User? User { get; set; }

    public string RequesterName { get; set; } = string.Empty;
    public string RequesterEmail { get; set; } = string.Empty;
    public string? RequesterPhoneNumber { get; set; }

    public string Subject { get; set; } = string.Empty;
    public string Category { get; set; } = SupportTicketCategories.GeneralInquiry;
    public string Priority { get; set; } = SupportTicketPriorities.Medium;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = SupportTicketStatuses.Open;
    public string Source { get; set; } = "contact-page";

    public string? AdminResponse { get; set; }
    public string? ResolutionSummary { get; set; }

    public int? AssignedAdminId { get; set; }
    public Admin? AssignedAdmin { get; set; }
    public DateTime? AssignedAtUtc { get; set; }

    public int? UpdatedByAdminId { get; set; }
    public Admin? UpdatedByAdmin { get; set; }
    public DateTime? FirstRespondedAtUtc { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public DateTime? ClosedAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
