using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Admin;

/// <summary>
/// DTO for displaying a club membership
/// </summary>
public class ClubMembershipDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string ClubType { get; set; } = string.Empty;
    public string ClubDisplayName { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
    public string PositionDisplayName { get; set; } = string.Empty;
    public DateTime JoinedAt { get; set; }
    public DateTime? PositionUpdatedAt { get; set; }
    public bool IsActive { get; set; }
}

/// <summary>
/// DTO for adding a user to a club
/// </summary>
public class AddClubMembershipDto
{
    [Required]
    public int UserId { get; set; }
    
    [Required]
    public string ClubType { get; set; } = string.Empty;
    
    [Required]
    public string Position { get; set; } = "Member";
}

/// <summary>
/// DTO for updating a club membership position
/// </summary>
public class UpdateClubMembershipDto
{
    [Required]
    public string Position { get; set; } = string.Empty;
}

/// <summary>
/// DTO for user with their club memberships
/// </summary>
public class UserWithMembershipsDto
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? Department { get; set; }
    public string? StudentId { get; set; }
    public string? PhoneNumber { get; set; }
    public bool IsActive { get; set; }
    public bool AccountLocked { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<ClubMembershipDto> ClubMemberships { get; set; } = new();
}

/// <summary>
/// DTO for bulk adding memberships to a user
/// </summary>
public class SetUserMembershipsDto
{
    [Required]
    public int UserId { get; set; }
    
    /// <summary>
    /// List of club memberships to set for this user.
    /// Any existing memberships not in this list will be removed.
    /// </summary>
    public List<ClubMembershipItemDto> Memberships { get; set; } = new();
}

public class ClubMembershipItemDto
{
    [Required]
    public string ClubType { get; set; } = string.Empty;
    
    [Required]
    public string Position { get; set; } = "Member";
}

/// <summary>
/// DTO for updating user's club position (legacy single-club support)
/// </summary>
public class UpdateUserClubPositionDto
{
    [Required]
    public string ClubPosition { get; set; } = string.Empty;
}

/// <summary>
/// DTO for updating user's role and position (legacy single-club support)
/// </summary>
public class UpdateUserRoleAndPositionDto
{
    [Required]
    public string Role { get; set; } = string.Empty;
    
    [Required]
    public string ClubPosition { get; set; } = "None";
}
