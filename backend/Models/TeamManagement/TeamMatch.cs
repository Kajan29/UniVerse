namespace UniVerse.Api.Models.TeamManagement;

public class TeamMatch
{
    public int Id { get; set; }
    public int TeamId { get; set; }
    public string SportType { get; set; } = string.Empty;
    public string MatchTitle { get; set; } = string.Empty;
    public string Purpose { get; set; } = string.Empty;
    public string Opponent { get; set; } = string.Empty;
    public DateTime MatchDate { get; set; }
    public string? Notes { get; set; }
    public string Status { get; set; } = TeamMatchStatuses.PendingBooking;
    public int CreatedByUserId { get; set; }
    public int? BookingId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public static class TeamMatchStatuses
{
    public const string PendingBooking = "Pending Booking";
    public const string Scheduled = "Scheduled";
}
