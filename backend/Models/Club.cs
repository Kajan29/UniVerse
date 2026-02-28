namespace UniVerse.Api.Models;

/// <summary>
/// Represents a club in the system
/// </summary>
public class Club
{
    public int Id { get; set; }
    
    /// <summary>
    /// Internal club identifier (MediaClub, SportsClub, EventManagement)
    /// </summary>
    public string ClubType { get; set; } = string.Empty;
    
    /// <summary>
    /// Display name of the club
    /// </summary>
    public string Name { get; set; } = string.Empty;
    
    /// <summary>
    /// Description of the club
    /// </summary>
    public string? Description { get; set; }
    
    /// <summary>
    /// Whether the club is active
    /// </summary>
    public bool IsActive { get; set; } = true;
    
    /// <summary>
    /// When the club was created
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    /// <summary>
    /// Club memberships
    /// </summary>
    public ICollection<ClubMembership> Memberships { get; set; } = new List<ClubMembership>();
}
