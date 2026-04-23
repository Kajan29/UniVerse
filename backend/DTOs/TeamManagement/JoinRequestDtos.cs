namespace UniVerse.Api.DTOs.TeamManagement;

public class SubmitJoinRequestDto
{
    public int TeamId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentNumber { get; set; } = string.Empty;
    public string? AdditionalInfo { get; set; }
}

public class RejectJoinRequestDto
{
    public string? Reason { get; set; }
}

public class JoinRequestResponseDto
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int TeamId { get; set; }
    public string TeamName { get; set; } = string.Empty;
    public string StudentName { get; set; } = string.Empty;
    public string StudentNumber { get; set; } = string.Empty;
    public string? AdditionalInfo { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
}
