namespace UniVerse.Api.DTOs.TeamManagement;

public class AssignPointsDto
{
    public int ActorUserId { get; set; }
    public int TeamId { get; set; }
    public int UserId { get; set; }
    public int Points { get; set; }
}

public class LeaderboardItemDto
{
    public int UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Points { get; set; }
    public int Rank { get; set; }
}
