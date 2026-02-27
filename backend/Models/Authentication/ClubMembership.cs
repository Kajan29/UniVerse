namespace UniVerse.Api.Models.Authentication;

/// <summary>
/// Club types available in the system
/// </summary>
public static class ClubTypes
{
    public const string MediaClub = "MediaClub";
    public const string SportsClub = "SportsClub";
    public const string EventManagement = "EventManagement";
    
    public static readonly string[] AllClubs = { MediaClub, SportsClub, EventManagement };
    
    public static bool IsValidClub(string club) => AllClubs.Contains(club);
    
    public static string GetDisplayName(string club) => club switch
    {
        MediaClub => "Media Club",
        SportsClub => "Sports Club",
        EventManagement => "Event Management",
        _ => club
    };
}

/// <summary>
/// Represents a user's membership in a club with their position
/// </summary>
public class ClubMembership
{
    public int Id { get; set; }
    
    /// <summary>
    /// The user who is a member of this club
    /// </summary>
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    
    /// <summary>
    /// The club type: MediaClub, SportsClub, EventManagement
    /// </summary>
    public string ClubType { get; set; } = string.Empty;
    
    /// <summary>
    /// Position in this club: Member, Treasurer, Secretary, VicePresident, President
    /// </summary>
    public string Position { get; set; } = ClubPositions.Member;
    
    /// <summary>
    /// When the user joined this club
    /// </summary>
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
    
    /// <summary>
    /// When the membership was last updated
    /// </summary>
    public DateTime? UpdatedAt { get; set; }
    
    /// <summary>
    /// Whether this membership is currently active
    /// </summary>
    public bool IsActive { get; set; } = true;
}
