namespace UniVerse.Api.Models.SportsBooking;

public class Facility
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int MaxPlayers { get; set; }
    public int MaxBookingHours { get; set; }
    public int AdvanceDaysLimit { get; set; } // How many days in advance can book
    public TimeSpan? MaintenanceStartTime { get; set; }
    public TimeSpan? MaintenanceEndTime { get; set; }
    public bool IsActive { get; set; } = true;
    public string Rules { get; set; } = string.Empty; // JSON or text rules
    public decimal PricePerHour { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    
    // Navigation
    public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
}
