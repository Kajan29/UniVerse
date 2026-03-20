namespace UniVerse.Api.Models.SportsBooking;

public class Facility
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public int Capacity { get; set; }
    public decimal PricePerHour { get; set; }
    public TimeSpan? MaintenanceStartTime { get; set; }
    public TimeSpan? MaintenanceEndTime { get; set; }
    public TimeSpan OpeningTime { get; set; }
    public TimeSpan ClosingTime { get; set; }
    public int MinBookingDuration { get; set; } = 1;
    public int MaxBookingDuration { get; set; } = 3;
    public int AdvanceBookingDaysLimit { get; set; } = 7;
    public int CancellationDeadlineHours { get; set; } = 24;
    public bool IsActive { get; set; } = true;
    public string? Rules { get; set; }
    public string? Amenities { get; set; }
    public string? ContactInfo { get; set; }
    public int MaxConsecutiveBookingsPerDay { get; set; } = 1;
    public bool RequiresApproval { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation
    public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
}
