namespace UniVerse.Api.Models.Authentication;

/// <summary>
/// User roles for the system
/// </summary>
public static class UserRoles
{
    public const string NormalStudent = "NormalStudent";
    public const string MediaClub = "MediaClub";
    public const string SportsClub = "SportsClub";
    public const string EventManagement = "EventManagement";
    
    public static readonly string[] AllRoles = { NormalStudent, MediaClub, SportsClub, EventManagement };
    
    public static bool IsValidRole(string role) => AllRoles.Contains(role);
}

/// <summary>
/// Regular user (students with different club/role memberships)
/// </summary>
public class User : BaseUser
{
    public string Username { get; set; } = string.Empty;
    
    /// <summary>
    /// User role: NormalStudent, MediaClub, SportsClub, EventManagement
    /// </summary>
    public string Role { get; set; } = UserRoles.NormalStudent;
    
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? Department { get; set; }
    public string? StudentId { get; set; }
    
    /// <summary>
    /// Profile bio/description
    /// </summary>
    public string? Bio { get; set; }
}
