namespace UniVerse.Api.Models;

/// <summary>
/// Tracks system-level activities: user created, role changed, club assigned, etc.
/// </summary>
public class ActivityLog
{
    public int Id { get; set; }
    public int? PerformedByUserId { get; set; }
    public string PerformedByUserType { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;       // e.g. "UserCreated", "RoleChanged", "ClubAssigned"
    public string EntityType { get; set; } = string.Empty;    // e.g. "Student", "Club", "StudentClub"
    public int? EntityId { get; set; }
    public string? Details { get; set; }                      // JSON or text with extra info
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
