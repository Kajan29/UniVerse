using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public class MediaMemberRequest
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string RequestedPosition { get; set; } = ClubPositions.Member;
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = MediaMemberRequestStatus.Pending;

    public int RequestedByUserId { get; set; }
    public int? ReviewedByUserId { get; set; }
    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }

    public User? User { get; set; }
    public User? RequestedByUser { get; set; }
    public User? ReviewedByUser { get; set; }
}

public static class MediaMemberRequestStatus
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
}
