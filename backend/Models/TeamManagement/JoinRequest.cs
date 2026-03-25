namespace UniVerse.Api.Models.TeamManagement;

public class JoinRequest
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public int TeamId { get; set; }
    public string? Message { get; set; }
    public string Status { get; set; } = JoinRequestStatuses.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public int? UserId { get; set; }
}

public static class JoinRequestStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
}
