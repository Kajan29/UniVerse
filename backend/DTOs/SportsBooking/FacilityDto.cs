namespace UniVerse.Api.DTOs.SportsBooking;

public class FacilityDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int MaxPlayers { get; set; }
    public int MaxBookingHours { get; set; }
    public int AdvanceDaysLimit { get; set; }
    public string? MaintenanceStartTime { get; set; }
    public string? MaintenanceEndTime { get; set; }
    public bool IsActive { get; set; }
    public string Rules { get; set; } = string.Empty;
    public decimal PricePerHour { get; set; }
}

public class CreateFacilityDto
{
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int MaxPlayers { get; set; }
    public int MaxBookingHours { get; set; }
    public int AdvanceDaysLimit { get; set; }
    public string? MaintenanceStartTime { get; set; }
    public string? MaintenanceEndTime { get; set; }
    public string Rules { get; set; } = string.Empty;
    public decimal PricePerHour { get; set; }
}

public class UpdateFacilityDto
{
    public string? Name { get; set; }
    public string? SportType { get; set; }
    public string? Location { get; set; }
    public string? Description { get; set; }
    public int? MaxPlayers { get; set; }
    public int? MaxBookingHours { get; set; }
    public int? AdvanceDaysLimit { get; set; }
    public string? MaintenanceStartTime { get; set; }
    public string? MaintenanceEndTime { get; set; }
    public bool? IsActive { get; set; }
    public string? Rules { get; set; }
    public decimal? PricePerHour { get; set; }
}
