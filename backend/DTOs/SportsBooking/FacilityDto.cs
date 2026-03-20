namespace UniVerse.Api.DTOs.SportsBooking;

public class FacilityDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public int Capacity { get; set; }
    public decimal PricePerHour { get; set; }
    public string? MaintenanceStartTime { get; set; }
    public string? MaintenanceEndTime { get; set; }
    public string? OpeningTime { get; set; }
    public string? ClosingTime { get; set; }
    public int MinBookingDuration { get; set; }
    public int MaxBookingDuration { get; set; }
    public int AdvanceBookingDaysLimit { get; set; }
    public int CancellationDeadlineHours { get; set; }
    public bool IsActive { get; set; }
    public string? Rules { get; set; }
    public string? Amenities { get; set; }
    public string? ContactInfo { get; set; }
    public int MaxConsecutiveBookingsPerDay { get; set; }
    public bool RequiresApproval { get; set; }
}

public class CreateFacilityDto
{
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public int Capacity { get; set; }
    public decimal PricePerHour { get; set; }
    public string? MaintenanceStartTime { get; set; }
    public string? MaintenanceEndTime { get; set; }
    public string OpeningTime { get; set; } = "08:00";
    public string ClosingTime { get; set; } = "22:00";
    public int MinBookingDuration { get; set; } = 1;
    public int MaxBookingDuration { get; set; } = 3;
    public int AdvanceBookingDaysLimit { get; set; } = 7;
    public int CancellationDeadlineHours { get; set; } = 24;
    public string? Rules { get; set; }
    public string? Amenities { get; set; }
    public string? ContactInfo { get; set; }
    public int MaxConsecutiveBookingsPerDay { get; set; } = 1;
    public bool RequiresApproval { get; set; } = false;
}

public class UpdateFacilityDto
{
    public string? Name { get; set; }
    public string? SportType { get; set; }
    public string? Location { get; set; }
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public int? Capacity { get; set; }
    public decimal? PricePerHour { get; set; }
    public string? MaintenanceStartTime { get; set; }
    public string? MaintenanceEndTime { get; set; }
    public string? OpeningTime { get; set; }
    public string? ClosingTime { get; set; }
    public int? MinBookingDuration { get; set; }
    public int? MaxBookingDuration { get; set; }
    public int? AdvanceBookingDaysLimit { get; set; }
    public int? CancellationDeadlineHours { get; set; }
    public bool? IsActive { get; set; }
    public string? Rules { get; set; }
    public string? Amenities { get; set; }
    public string? ContactInfo { get; set; }
    public int? MaxConsecutiveBookingsPerDay { get; set; }
    public bool? RequiresApproval { get; set; }
}
