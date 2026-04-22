using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace UniVerse.Api.DTOs.SupportTickets;

public class CreateSupportTicketDto
{
    [StringLength(120)]
    public string? Name { get; set; }

    [EmailAddress]
    [StringLength(120)]
    public string? Email { get; set; }

    [StringLength(20)]
    public string? PhoneNumber { get; set; }

    [Required]
    [StringLength(160, MinimumLength = 5)]
    public string Subject { get; set; } = string.Empty;

    [StringLength(40)]
    public string? Category { get; set; }

    [StringLength(20)]
    public string? Priority { get; set; }

    [Required]
    [StringLength(2000, MinimumLength = 10)]
    public string Description { get; set; } = string.Empty;

    [StringLength(40)]
    public string? Source { get; set; }
}

public class SupportTicketLinkedTicketDto
{
    public int Id { get; set; }
    public string TicketCode { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Priority { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? ResolutionSummary { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public DateTime? ClosedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
}

public class SupportTicketDto
{
    public int Id { get; set; }
    public string TicketCode { get; set; } = string.Empty;
    public int? UserId { get; set; }
    public int? ParentTicketId { get; set; }
    public string RequesterName { get; set; } = string.Empty;
    public string RequesterEmail { get; set; } = string.Empty;
    public string? RequesterPhoneNumber { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Priority { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? AttachmentImageUrl { get; set; }
    public string Status { get; set; } = string.Empty;
    public string Source { get; set; } = string.Empty;
    public string TriageReason { get; set; } = string.Empty;
    public string[] Tags { get; set; } = [];
    public string? AdminResponse { get; set; }
    public string? ResolutionSummary { get; set; }
    public string? FollowUpReason { get; set; }
    public int? AssignedAdminId { get; set; }
    public string? AssignedAdminName { get; set; }
    public int? UpdatedByAdminId { get; set; }
    public string? UpdatedByAdminName { get; set; }
    public DateTime? AssignedAtUtc { get; set; }
    public DateTime? FirstRespondedAtUtc { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public DateTime? ClosedAtUtc { get; set; }
    public DateTime? ReopenedAtUtc { get; set; }
    public int FollowUpCount { get; set; }
    public SupportTicketLinkedTicketDto? ParentTicket { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public List<SupportTicketMessageDto> Messages { get; set; } = [];
}

public class SupportTicketAdminSummaryDto
{
    public int TotalTickets { get; set; }
    public int OpenTickets { get; set; }
    public int InProgressTickets { get; set; }
    public int ResolvedTickets { get; set; }
    public int ClosedTickets { get; set; }
    public int UrgentTickets { get; set; }
    public int UnassignedTickets { get; set; }
    public int EscalatedTickets { get; set; }
    public int PendingTickets { get; set; }
}

public class UpdateSupportTicketAdminDto
{
    [StringLength(20)]
    public string? Status { get; set; }

    [StringLength(20)]
    public string? Priority { get; set; }

    [StringLength(2000)]
    public string? AdminResponse { get; set; }

    [StringLength(2000)]
    public string? ResolutionSummary { get; set; }

    [StringLength(400)]
    public string? TagsCsv { get; set; }

    public bool AssignToMe { get; set; }
}

public class AddSupportTicketMessageDto
{
    [Required]
    [StringLength(4000, MinimumLength = 1)]
    public string Message { get; set; } = string.Empty;

    public bool IsInternalNote { get; set; }
}

public class CreateSupportTicketFormDto
{
    [StringLength(120)]
    public string? Name { get; set; }

    [EmailAddress]
    [StringLength(120)]
    public string? Email { get; set; }

    [StringLength(20)]
    public string? PhoneNumber { get; set; }

    [Required]
    [StringLength(160, MinimumLength = 5)]
    public string Subject { get; set; } = string.Empty;

    [StringLength(40)]
    public string? Category { get; set; }

    [StringLength(20)]
    public string? Priority { get; set; }

    [Required]
    [StringLength(2000, MinimumLength = 10)]
    public string Description { get; set; } = string.Empty;

    [StringLength(40)]
    public string? Source { get; set; }

    public IFormFile? Attachment { get; set; }
}

public class AddSupportTicketMessageFormDto
{
    [Required]
    [StringLength(4000, MinimumLength = 1)]
    public string Message { get; set; } = string.Empty;

    public bool IsInternalNote { get; set; }

    public IFormFile? Attachment { get; set; }
}

public class SupportTicketMessageDto
{
    public int Id { get; set; }
    public int TicketId { get; set; }
    public string SenderType { get; set; } = string.Empty;
    public string SenderName { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string? AttachmentImageUrl { get; set; }
    public bool IsInternalNote { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}

public class ReopenSupportTicketDto
{
    [Required]
    [StringLength(1200, MinimumLength = 5)]
    public string Reason { get; set; } = string.Empty;
}

public class SupportTicketFaqSuggestionDto
{
    public string Question { get; set; } = string.Empty;
    public string Answer { get; set; } = string.Empty;
}

public class SupportTicketFaqSuggestionsRequestDto
{
    [Required]
    [StringLength(2000, MinimumLength = 2)]
    public string Text { get; set; } = string.Empty;

    [StringLength(40)]
    public string? Category { get; set; }
}

public class SupportTicketAnalyticsDto
{
    public int TotalToday { get; set; }
    public int ResolvedToday { get; set; }
    public int PendingNow { get; set; }
    public List<SupportTicketAnalyticsItemDto> CommonIssueTypes { get; set; } = [];
}

public class SupportTicketAnalyticsItemDto
{
    public string Category { get; set; } = string.Empty;
    public int Count { get; set; }
}

public class GenerateSupportTicketResponseDto
{
    [StringLength(60)]
    public string? Tone { get; set; }

    [StringLength(1200)]
    public string? ExtraContext { get; set; }
}

public class SupportTicketAiResponseDto
{
    public string SuggestedResponse { get; set; } = string.Empty;
    public string Model { get; set; } = "gemini-1.5-flash";
}

public class SupportTicketAiIntakeRequestDto
{
    [Required]
    [StringLength(4000, MinimumLength = 6)]
    public string Text { get; set; } = string.Empty;
}

public class SupportTicketAiIntakeSuggestionDto
{
    public string TranslatedEnglishText { get; set; } = string.Empty;
    public string TranslatedTamilText { get; set; } = string.Empty;
    public string TranslatedSinhalaText { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? RequesterName { get; set; }
    public string? RequesterEmail { get; set; }
    public string? RequesterPhoneNumber { get; set; }
    public string? DetectedLanguage { get; set; }
    public string Model { get; set; } = "gpt-4.1-mini";
}
