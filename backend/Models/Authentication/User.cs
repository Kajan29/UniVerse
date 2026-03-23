using UniVerse.Api.Models;

namespace UniVerse.Api.Models.Authentication;

/// <summary>
/// User types for the system
/// </summary>
public static class UserRoles
{
    public const string NormalStudent = "NormalStudent";
    public const string ClubMember = "ClubMember"; // User who is member of at least one club
    
    public static readonly string[] AllRoles = { NormalStudent, ClubMember };
    
    public static bool IsValidRole(string role) => AllRoles.Contains(role);
}

/// <summary>
/// Regular user (students with different club/role memberships)
/// </summary>
public class User : BaseUser
{
    public string Username { get; set; } = string.Empty;
    
    /// <summary>
    /// User role: NormalStudent (no clubs), ClubMember (has club memberships)
    /// </summary>
    public string Role { get; set; } = UserRoles.NormalStudent;

    /// <summary>
    /// Legacy field - kept for backward compatibility
    /// Use ClubMemberships collection instead
    /// </summary>
    public string ClubPosition { get; set; } = ClubPositions.None;
    
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? Department { get; set; }
    public string? StudentId { get; set; }
    
    public string? Bio { get; set; }

    /// <summary>
    /// URL to user's profile image stored in Cloudinary
    /// </summary>
    public string? ProfileImageUrl { get; set; }

    /// <summary>
    /// Cloudinary public ID for the profile image (used for deletion)
    /// </summary>
    public string? ProfileImagePublicId { get; set; }

    public DateTime? StudyAreaBookingRestrictedUntilUtc { get; set; }
    public string? StudyAreaBookingRestrictionReason { get; set; }
    public DateTime? StudyAreaRestrictionUpdatedAtUtc { get; set; }
    
    /// <summary>
    /// Club memberships for this user
    /// </summary>
    public ICollection<ClubMembership> ClubMemberships { get; set; } = new List<ClubMembership>();
}
