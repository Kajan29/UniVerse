namespace UniVerse.Api.Models.TeamManagement;

public class TeamManagementTeam
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public int? CaptainUserId { get; set; }
    public int? CoachUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
