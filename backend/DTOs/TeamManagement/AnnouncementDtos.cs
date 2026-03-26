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
    public int CreatedByUserId { get; set; }
    public string CreatedByName { get; set; } = string.Empty;
    public string CreatedByRole { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
