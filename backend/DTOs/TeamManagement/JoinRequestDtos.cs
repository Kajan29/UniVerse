namespace UniVerse.Api.DTOs.TeamManagement;

public class CreateJoinRequestDto
{
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public int TeamId { get; set; }
    public string? Message { get; set; }
}

public class ReviewJoinRequestDto
{
    public int ActorUserId { get; set; }
}

public class JoinRequestResponseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public int TeamId { get; set; }
    public string? Message { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
