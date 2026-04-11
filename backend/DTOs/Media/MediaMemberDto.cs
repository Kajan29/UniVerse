using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Media;

// --- Request DTOs ---

public class CreateMediaMemberRequestDto
{
    [Required]
    public int UserId { get; set; }

    [Required]
    public string RequestedPosition { get; set; } = "Member";

    [MaxLength(400)]
    public string Reason { get; set; } = string.Empty;
}

public class ReviewMediaMemberRequestDto
{
    [Required]
    public bool Approve { get; set; }
}

public class UpdateMediaMemberPositionDto
{
    [Required]
    public string Position { get; set; } = "Member";
}

// --- Response DTOs ---

public class MediaMemberRequestItemDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string RequestedPosition { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime RequestedAt { get; set; }
}

public class MediaClubMemberDto
{
    public int MembershipId { get; set; }
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Department { get; set; }
    public string Position { get; set; } = string.Empty;
    public string PositionDisplayName { get; set; } = string.Empty;
    public bool IsLeadership { get; set; }
    public DateTime JoinedAt { get; set; }
    public DateTime? PositionUpdatedAt { get; set; }
}

public class MediaUserSearchItemDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Department { get; set; }
    public bool AlreadyMember { get; set; }
    public bool HasPendingRequest { get; set; }
}

public class MediaMemberSummaryDto
{
    public int TotalMembers { get; set; }
    public int LeadershipCount { get; set; }
    public int RegularMemberCount { get; set; }
    public int PendingRequests { get; set; }
    public MediaClubMemberDto? President { get; set; }
    public MediaClubMemberDto? VicePresident { get; set; }
    public MediaClubMemberDto? Secretary { get; set; }
    public MediaClubMemberDto? Treasurer { get; set; }
    public bool PresidentAvailable { get; set; }
    public bool VicePresidentAvailable { get; set; }
    public bool SecretaryAvailable { get; set; }
    public bool TreasurerAvailable { get; set; }
}

// --- Student self-request DTO ---

public class StudentJoinMediaClubRequestDto
{
    [MaxLength(400)]
    public string Reason { get; set; } = string.Empty;
}
