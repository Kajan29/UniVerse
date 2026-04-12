using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.StudyArea;

public class StudyAreaRoomFurnitureItemDto
{
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public int Length { get; set; }
    public int Width { get; set; }
    public int X { get; set; }
    public int Y { get; set; }
    public int Rotation { get; set; }
    public int TableNumber { get; set; }
    public bool HasPlug { get; set; }
    public string Label { get; set; } = string.Empty;
}

public class StudyAreaChairDto
{
    public string ChairId { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public int TableNumber { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public int Rotation { get; set; }
}

public class StudyAreaRoomDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Width { get; set; }
    public int Height { get; set; }
    public string Shape { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
    public string EntranceSide { get; set; } = string.Empty;
    public int AvailableFromMinutes { get; set; }
    public int AvailableToMinutes { get; set; }
    public int TableCount { get; set; }
    public int ChairCount { get; set; }
    public List<StudyAreaRoomFurnitureItemDto> Furniture { get; set; } = new();
    public List<StudyAreaChairDto> Chairs { get; set; } = new();
}

public class StudyAreaChairAvailabilityDto
{
    public int? BookingId { get; set; }
    public string ChairId { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public int TableNumber { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public int Rotation { get; set; }
    public string Status { get; set; } = "available";
    public string StatusText { get; set; } = "Available";
    public DateTime? BookedFromUtc { get; set; }
    public DateTime? BookedToUtc { get; set; }
    public string? BookedByName { get; set; }
}

public class StudyAreaAvailabilityResponseDto
{
    public int RoomId { get; set; }
    public DateTime SlotStartUtc { get; set; }
    public DateTime SlotEndUtc { get; set; }
    public List<StudyAreaChairAvailabilityDto> Chairs { get; set; } = new();
}

public class CreateStudySeatBookingDto
{
    [Range(1, int.MaxValue)]
    public int RoomId { get; set; }

    [Required]
    [StringLength(80, MinimumLength = 3)]
    public string ChairId { get; set; } = string.Empty;

    [Required]
    public DateTime StartTimeUtc { get; set; }

    [Required]
    public DateTime EndTimeUtc { get; set; }
}

public class StudySeatBookingDto
{
    public int Id { get; set; }
    public int RoomId { get; set; }
    public string RoomName { get; set; } = string.Empty;
    public string ChairId { get; set; } = string.Empty;
    public string ChairLabel { get; set; } = string.Empty;
    public int BookedByUserId { get; set; }
    public string BookedByName { get; set; } = string.Empty;
    public DateTime StartTimeUtc { get; set; }
    public DateTime EndTimeUtc { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
}

public class StudyAreaAdminBookingSummaryDto
{
    public int TotalBookings { get; set; }
    public int UpcomingBookings { get; set; }
    public int ActiveNowBookings { get; set; }
    public int CancelledBookings { get; set; }
    public int PendingReportsCount { get; set; }
}

public class UpdateStudySeatBookingStatusDto
{
    [Required]
    [StringLength(20)]
    public string Status { get; set; } = string.Empty;
}

public class CreateStudySeatBookingReportDto
{
    [Required]
    [StringLength(30)]
    public string Reason { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Details { get; set; }
}

public class StudySeatBookingReportDto
{
    public int Id { get; set; }
    public int BookingId { get; set; }
    public int ReportedByUserId { get; set; }
    public string ReportedByName { get; set; } = string.Empty;
    public int ReportedUserId { get; set; }
    public string ReportedUserName { get; set; } = string.Empty;
    public int RoomId { get; set; }
    public string RoomName { get; set; } = string.Empty;
    public string ChairId { get; set; } = string.Empty;
    public string ChairLabel { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string? Details { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? AdminAction { get; set; }
    public string? AdminNotes { get; set; }
    public int? ReviewedByAdminId { get; set; }
    public DateTime? ReviewedAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}

public class ReviewStudySeatBookingReportDto
{
    [Required]
    [StringLength(30)]
    public string Action { get; set; } = string.Empty;

    [StringLength(500)]
    public string? AdminNotes { get; set; }

    [Range(1, 720)]
    public int? RestrictHours { get; set; }
}

public class RestrictedStudyAreaUserDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? RestrictionReason { get; set; }
    public DateTime? RestrictedUntilUtc { get; set; }
    public DateTime? RestrictionUpdatedAtUtc { get; set; }
}

public class UnrestrictStudyAreaUserDto
{
    [StringLength(500)]
    public string? AdminNotes { get; set; }
}
