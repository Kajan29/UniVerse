namespace UniVerse.Api.DTOs.Notifications;

public class NotificationMessageDto
{
    public string Type { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public object? Data { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}