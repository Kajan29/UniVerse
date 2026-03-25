namespace UniVerse.Api.Models.TeamManagement;

public class TeamAnnouncement
{
    public int Id { get; set; }
    public int TeamId { get; set; }
    public string Message { get; set; } = string.Empty;
    public int CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
