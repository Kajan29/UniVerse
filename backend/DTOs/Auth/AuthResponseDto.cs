namespace UniVerse.Api.DTOs.Auth;

public class AuthResponseDto
{
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;

    /// <summary>
    /// UserType: Admin or User
    /// </summary>
    public string UserType { get; set; } = string.Empty;

    public int UserId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string? Username { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string? ProfileImageUrl { get; set; }
    public bool IsFirstLogin { get; set; }

    /// <summary>
    /// Role: For Admin (admin/superadmin), For User (NormalStudent/ClubMember)
    /// </summary>
    public string Role { get; set; } = string.Empty;

    /// <summary>
    /// Club memberships for the user (empty for Admin users)
    /// </summary>
    public List<ClubMembershipResponse> ClubMemberships { get; set; } = new();

    // Team management context for test login and role-based UI
    public int? TeamId { get; set; }
    public string? TeamName { get; set; }
    public string? TeamRole { get; set; }
}

/// <summary>
/// Club membership info returned with authentication
/// </summary>
public class ClubMembershipResponse
{
    public string ClubType { get; set; } = string.Empty;
    public string ClubDisplayName { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
    public string PositionDisplayName { get; set; } = string.Empty;
    public bool IsLeadership { get; set; }
}
