using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Admin;

/// <summary>
/// DTO for displaying a club
/// </summary>
public class ClubDto
{
    public int Id { get; set; }
    public string ClubType { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public int MemberCount { get; set; }
}

/// <summary>
/// DTO for club summary with position holders
/// </summary>
public class ClubSummaryDto
{
    public string ClubType { get; set; } = string.Empty;
    public string ClubName { get; set; } = string.Empty;
    public int TotalMembers { get; set; }
    public int ActiveMembers { get; set; }
    
    // Position holders
    public PositionHolderDto? President { get; set; }
    public PositionHolderDto? VicePresident { get; set; }
    public PositionHolderDto? Secretary { get; set; }
    public PositionHolderDto? Treasurer { get; set; }
    public int RegularMemberCount { get; set; }
    
    // Position availability
    public bool PresidentAvailable { get; set; }
    public bool VicePresidentAvailable { get; set; }
    public bool SecretaryAvailable { get; set; }
    public bool TreasurerAvailable { get; set; }
}

/// <summary>
/// DTO for position holder info
/// </summary>
public class PositionHolderDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Department { get; set; }
    public string Position { get; set; } = string.Empty;
    public string PositionDisplayName { get; set; } = string.Empty;
    public DateTime JoinedAt { get; set; }
    public DateTime? PositionUpdatedAt { get; set; }
}

/// <summary>
/// DTO for high position holder across all clubs
/// </summary>
public class HighPositionHolderDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string ClubType { get; set; } = string.Empty;
    public string ClubName { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
    public string PositionDisplayName { get; set; } = string.Empty;
    public bool CanHoldMoreHighPositions { get; set; } = false;
}

/// <summary>
/// DTO for assigning a club position
/// </summary>
public class AssignClubPositionDto
{
    [Required]
    public int UserId { get; set; }
    
    [Required]
    public string ClubType { get; set; } = string.Empty;
    
    [Required]
    public string Position { get; set; } = "Member";
    
    /// <summary>
    /// If true, will demote the current holder to Member and assign this user
    /// </summary>
    public bool ReplaceExisting { get; set; } = false;
}

/// <summary>
/// DTO for updating club membership position
/// </summary>
public class UpdateClubMembershipDto
{
    [Required]
    public string Position { get; set; } = "Member";
    
    /// <summary>
    /// If true, will demote the current holder to Member and assign this user
    /// </summary>
    public bool ReplaceExisting { get; set; } = false;
}

/// <summary>
/// DTO for user club info (showing all their memberships)
/// </summary>
public class UserClubInfoDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Department { get; set; }
    public bool IsActive { get; set; }
    
    // Club memberships
    public List<ClubMembershipDto> CurrentMemberships { get; set; } = new();
    
    // What user can still do
    public bool HasHighPosition { get; set; }
    public string? HighPositionClub { get; set; }
    public string? HighPositionName { get; set; }
    public List<string> AvailableClubsForMembership { get; set; } = new();
    public bool CanTakeHighPositionInAnyClub { get; set; }
}

/// <summary>
/// DTO for position validation result
/// </summary>
public class PositionValidationResult
{
    public bool IsValid { get; set; }
    public string Message { get; set; } = string.Empty;
    public List<string> Errors { get; set; } = new();
    public List<string> Warnings { get; set; } = new();
    
    // Details
    public bool UserAlreadyInClub { get; set; }
    public bool PositionAlreadyTaken { get; set; }
    public bool UserHasHighPositionElsewhere { get; set; }
    public string? ExistingHighPositionClub { get; set; }
    public string? ExistingHighPosition { get; set; }
    
    // Current holder info (for replace functionality)
    public int? CurrentHolderId { get; set; }
    public string? CurrentHolderName { get; set; }
    public bool CanReplaceCurrentHolder { get; set; }
}

/// <summary>
/// DTO for bulk position operations
/// </summary>
public class BulkAssignPositionsDto
{
    public List<AssignClubPositionDto> Assignments { get; set; } = new();
}

/// <summary>
/// DTO for available positions in a club
/// </summary>
public class AvailablePositionsDto
{
    public string ClubType { get; set; } = string.Empty;
    public string ClubName { get; set; } = string.Empty;
    public List<AvailablePositionItem> Positions { get; set; } = new();
}

public class AvailablePositionItem
{
    public string Position { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public bool IsAvailable { get; set; }
    public bool IsHighPosition { get; set; }
    public string? CurrentHolderName { get; set; }
    public string BadgeColor { get; set; } = string.Empty;
}

/// <summary>
/// DTO for data fix result
/// </summary>
public class DataFixResultDto
{
    public int TotalIssuesFound { get; set; }
    public int DuplicatePositionsFixed { get; set; }
    public int UsersWithMultipleHighPositionsFixed { get; set; }
    public List<DataFixDetailDto> Details { get; set; } = new();
    public string Summary { get; set; } = string.Empty;
}

public class DataFixDetailDto
{
    public string Type { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string UserName { get; set; } = string.Empty;
    public string ClubName { get; set; } = string.Empty;
    public string OldPosition { get; set; } = string.Empty;
    public string NewPosition { get; set; } = string.Empty;
}
