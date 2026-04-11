namespace UniVerse.Api.Models;

/// <summary>
/// Available clubs in the system
/// </summary>
public static class Clubs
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
/// Positions within a club
/// </summary>
public static class ClubPositions
{
    public const string None = "None"; // For legacy support / no position
    public const string President = "President";
    public const string VicePresident = "VicePresident";
    public const string Secretary = "Secretary";
    public const string Treasurer = "Treasurer";
    public const string Member = "Member";
    
    // Canonical hierarchy: President > Vice President > Secretary > Treasurer > Member
    public static readonly string[] AllPositions = { None, President, VicePresident, Secretary, Treasurer, Member };
    public static readonly string[] ClubOnlyPositions = { President, VicePresident, Secretary, Treasurer, Member };
    public static readonly string[] LeadershipPositions = { President, VicePresident, Secretary, Treasurer };
    
    public static bool IsValidPosition(string position) => AllPositions.Contains(position);
    public static bool IsValidClubPosition(string position) => ClubOnlyPositions.Contains(position);
    public static bool IsLeadershipPosition(string position) => LeadershipPositions.Contains(position);

    /// <summary>
    /// Returns hierarchy rank where lower number means higher authority.
    /// Unknown values default to lowest priority.
    /// </summary>
    public static int GetHierarchyRank(string position) => position switch
    {
        President => 0,
        VicePresident => 1,
        Secretary => 2,
        Treasurer => 3,
        Member => 4,
        None => 5,
        _ => 6
    };
    
    public static string GetDisplayName(string position) => position switch
    {
        VicePresident => "Vice President",
        _ => position
    };
}

/// <summary>
/// Represents a user's membership in a club with their position
/// </summary>
public class ClubMembership
{
    public int Id { get; set; }
    
    /// <summary>
    /// The user who is a member
    /// </summary>
    public int UserId { get; set; }
    
    /// <summary>
    /// The club id (foreign key to Clubs table)
    /// </summary>
    public int? ClubId { get; set; }
    
    /// <summary>
    /// The club type: MediaClub, SportsClub, EventManagement
    /// Legacy field - kept for backward compatibility
    /// </summary>
    public string ClubType { get; set; } = string.Empty;
    
    /// <summary>
    /// Position in the club: Member, Treasurer, Secretary, VicePresident, President
    /// </summary>
    public string Position { get; set; } = ClubPositions.Member;
    
    /// <summary>
    /// When the membership was created
    /// </summary>
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
    
    /// <summary>
    /// When the position was last updated
    /// </summary>
    public DateTime? PositionUpdatedAt { get; set; }
    
    /// <summary>
    /// Whether membership is active
    /// </summary>
    public bool IsActive { get; set; } = true;
    
    // Navigation properties
    public virtual Authentication.User? User { get; set; }
    public virtual Club? Club { get; set; }
    
    /// <summary>
    /// Check if this membership holds a high/leadership position
    /// </summary>
    public bool IsHighPosition => ClubPositions.IsLeadershipPosition(Position);
}
