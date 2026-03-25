namespace UniVerse.Api.Models.TeamManagement;

public class TeamFacilityBooking
{
    public int Id { get; set; }
    public int FacilityId { get; set; }
    public int? MatchId { get; set; }
    public string SportType { get; set; } = string.Empty;
    public int UserId { get; set; }
    public string Role { get; set; } = TeamManagementRoles.NormalStudent;
    public DateTime Date { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string Status { get; set; } = TeamFacilityBookingStatuses.Pending;
    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public int? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public string? RejectionReason { get; set; }
    public int CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public static class TeamFacilityBookingStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
}
