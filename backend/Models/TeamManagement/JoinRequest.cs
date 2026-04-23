namespace UniVerse.Api.Models.TeamManagement;

public class JoinRequest
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int TeamId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentNumber { get; set; } = string.Empty;
    public string? AdditionalInfo { get; set; }
    public string Status { get; set; } = JoinRequestStatuses.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public int? ReviewedByUserId { get; set; }
    public DateTime? ReviewedAt { get; set; }
}

public static class JoinRequestStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
}
