namespace UniVerse.Api.DTOs.TeamManagement;

public class CreateAnnouncementDto
{
    public int ActorUserId { get; set; }
    public int TeamId { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class AnnouncementResponseDto
{
    public int Id { get; set; }
    public int TeamId { get; set; }
    public string Message { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
