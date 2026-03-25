namespace UniVerse.Api.Models.TeamManagement;

public class TeamPoint
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int TeamId { get; set; }
    public int Points { get; set; }
    public int UpdatedByUserId { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
