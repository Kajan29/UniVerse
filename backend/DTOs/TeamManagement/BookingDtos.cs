namespace UniVerse.Api.DTOs.TeamManagement;

public class BookingRequestDto
{
    public int ActorUserId { get; set; }
    public int? TeamId { get; set; }
    public int? MatchId { get; set; }
    public int FacilityId { get; set; }
    public string? SportType { get; set; }
    public DateTime Date { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
}

public class BookingApprovalDto
{
    public int ActorUserId { get; set; }
    public int BookingId { get; set; }
    public string Decision { get; set; } = string.Empty;
    public string? RejectionReason { get; set; }
}

public class UpdatePendingBookingDto
{
    public int ActorUserId { get; set; }
    public int FacilityId { get; set; }
    public DateTime Date { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
}

public class FacilityAvailabilityDto
{
    public int FacilityId { get; set; }
    public DateTime Date { get; set; }
    public List<BlockedSlotDto> BlockedSlots { get; set; } = new();
}

public class BlockedSlotDto
{
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string Status { get; set; } = string.Empty;
    public string BlockReason { get; set; } = string.Empty;
}

public class BookingResponseDto
{
    public int Id { get; set; }
    public int FacilityId { get; set; }
    public string FacilityName { get; set; } = string.Empty;
    public int? MatchId { get; set; }
    public string MatchTitle { get; set; } = string.Empty;
    public int RequestedByUserId { get; set; }
    public string Role { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public DateTime RequestedAt { get; set; }
    public int? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public string? RejectionReason { get; set; }
    public DateTime Date { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string Status { get; set; } = string.Empty;
}
