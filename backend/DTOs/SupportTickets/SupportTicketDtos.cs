using System.ComponentModel.DataAnnotations;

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

    [Required]
    [StringLength(40)]
    public string Category { get; set; } = string.Empty;

    [Required]
    [StringLength(20)]
    public string Priority { get; set; } = string.Empty;

    [Required]
    [StringLength(2000, MinimumLength = 10)]
    public string Description { get; set; } = string.Empty;

    [StringLength(40)]
    public string? Source { get; set; }
}

public class SupportTicketDto
{
    public int Id { get; set; }
    public string TicketCode { get; set; } = string.Empty;
    public int? UserId { get; set; }
    public string RequesterName { get; set; } = string.Empty;
    public string RequesterEmail { get; set; } = string.Empty;
    public string? RequesterPhoneNumber { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Priority { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Source { get; set; } = string.Empty;
    public string? AdminResponse { get; set; }
    public string? ResolutionSummary { get; set; }
    public int? AssignedAdminId { get; set; }
    public string? AssignedAdminName { get; set; }
    public int? UpdatedByAdminId { get; set; }
    public string? UpdatedByAdminName { get; set; }
    public DateTime? AssignedAtUtc { get; set; }
    public DateTime? FirstRespondedAtUtc { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public DateTime? ClosedAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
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

    public bool AssignToMe { get; set; }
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
