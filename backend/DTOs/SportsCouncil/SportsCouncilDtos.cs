using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.SportsCouncil;

public class UserListDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
}

public class TaskDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int AssignedTo { get; set; }
    public string AssignedToName { get; set; } = string.Empty;
    public DateTime Deadline { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class CreateTaskDto
{
    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(2000)]
    public string? Description { get; set; }

    [Required]
    public int AssignedTo { get; set; }

    [Required]
    public DateTime Deadline { get; set; }
}

public class UpdateTaskStatusDto
{
    [Required]
    [RegularExpression("^(Pending|In Progress|Completed)$")]
    public string Status { get; set; } = string.Empty;
}

public class AddPointsDto
{
    [Required]
    public int UserId { get; set; }

    [Required]
    [Range(-500, 500)]
    public int Points { get; set; }

    [Required]
    [MaxLength(500)]
    public string Reason { get; set; } = string.Empty;
}

public class PointsLogDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public int Points { get; set; }
    public string Reason { get; set; } = string.Empty;
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class UserPointsDto
{
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public int TotalPoints { get; set; }
    public List<PointsLogDto> Logs { get; set; } = new();
}

public class CreateAttendanceDto
{
    [Required]
    public int UserId { get; set; }

    [Required]
    public DateTime Date { get; set; }

    [Required]
    [RegularExpression("^(ON_TIME|LATE|ABSENT)$")]
    public string Status { get; set; } = string.Empty;
}

public class AttendanceDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public string Status { get; set; } = string.Empty;
    public int PointsImpact { get; set; }
}

public class LeaderboardItemDto
{
    public int UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public int Points { get; set; }
}

public class DashboardSummaryDto
{
    public int TotalBookings { get; set; }
    public int PendingApprovals { get; set; }
    public int ActiveMembers { get; set; }
    public decimal TotalRevenue { get; set; }
}

public class BookingTrendPointDto
{
    public string Month { get; set; } = string.Empty;
    public int Futsal { get; set; }
    public int Badminton { get; set; }
    public int Basketball { get; set; }
}

public class ActivityLogTimelineDto
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public string Action { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
}

public class CouncilBookingDto
{
    public int Id { get; set; }
    public DateTime Date { get; set; }
    public string Sport { get; set; } = string.Empty;
    public string Requester { get; set; } = string.Empty;
    public string Venue { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public decimal BookedHours { get; set; }
    public decimal Amount { get; set; }
    public string Description { get; set; } = string.Empty;
}

public class ApproveCouncilBookingDto
{
    public bool Approve { get; set; }
    [MaxLength(500)]
    public string? Remarks { get; set; }
}

public class DashboardReportDto
{
    public List<BookingTrendPointDto> BookingTrends { get; set; } = new();
}

public class TeamListItemDto
{
    public int Id { get; set; }
    public string Team { get; set; } = string.Empty;
    public string Captain { get; set; } = string.Empty;
    public int Players { get; set; }
    public int TeamPoints { get; set; }
}

public class EventListItemDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public string Location { get; set; } = string.Empty;
    public int Participants { get; set; }
}
