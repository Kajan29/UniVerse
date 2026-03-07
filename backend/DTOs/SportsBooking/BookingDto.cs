namespace UniVerse.Api.DTOs.SportsBooking;

public class BookingDto
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentEmail { get; set; } = string.Empty;
    public int FacilityId { get; set; }
    public string FacilityName { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public DateTime BookingDate { get; set; }
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public int NumberOfPlayers { get; set; }
    public string Purpose { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? CancellationReason { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public string? ApprovedByAdminName { get; set; }
}

public class CreateBookingDto
{
    public int FacilityId { get; set; }
    public DateTime BookingDate { get; set; }
    public string StartTime { get; set; } = string.Empty; // Format: "14:00"
    public string EndTime { get; set; } = string.Empty;   // Format: "16:00"
    public int NumberOfPlayers { get; set; }
    public string Purpose { get; set; } = string.Empty;
}

public class CancelBookingDto
{
    public string Reason { get; set; } = string.Empty;
}

public class ApproveBookingDto
{
    public bool Approve { get; set; }
    public string? Remarks { get; set; }
}

public class AvailableSlotDto
{
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public bool IsAvailable { get; set; }
}
