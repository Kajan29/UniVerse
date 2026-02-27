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
/// Club positions for users who are part of clubs
/// </summary>
public static class ClubPositions
{
    public const string None = "None";
    public const string Member = "Member";
    public const string Treasurer = "Treasurer";
    public const string Secretary = "Secretary";
    public const string VicePresident = "VicePresident";
    public const string President = "President";
    
    public static readonly string[] AllPositions = { None, Member, Treasurer, Secretary, VicePresident, President };
    public static readonly string[] LeadershipPositions = { Treasurer, Secretary, VicePresident, President };
    public static readonly string[] MemberOnlyPositions = { Member };
    
    public static bool IsValidPosition(string position) => AllPositions.Contains(position);
    
    /// <summary>
    /// Check if this is a leadership position (not Member or None)
    /// </summary>
    public static bool IsLeadershipPosition(string position) => LeadershipPositions.Contains(position);
    
    // Display friendly names
    public static string GetDisplayName(string position) => position switch
    {
        VicePresident => "Vice President",
        _ => position
    };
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
    /// Club memberships for this user
    /// </summary>
    public ICollection<ClubMembership> ClubMemberships { get; set; } = new List<ClubMembership>();
}
