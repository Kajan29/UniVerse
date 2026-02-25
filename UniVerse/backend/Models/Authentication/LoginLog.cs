// TODO: Implement LoginLog model
namespace UniVerse.Api.Models.Authentication;

public class LoginLog
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string UserType { get; set; } = string.Empty;
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public bool IsSuccess { get; set; }
    public string? FailureReason { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
