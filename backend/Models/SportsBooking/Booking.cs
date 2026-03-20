using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models.SportsBooking;

public class Booking
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int FacilityId { get; set; }
    public DateTime BookingDate { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public int NumberOfPlayers { get; set; }
    public string Purpose { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending"; // Pending, Confirmed, Cancelled, Completed
    public string? CancellationReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public int? ApprovedByAdminId { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    
    // Navigation Properties
    public Facility Facility { get; set; } = null!;
    public User Student { get; set; } = null!;
    public Admin? ApprovedByAdmin { get; set; }
}
