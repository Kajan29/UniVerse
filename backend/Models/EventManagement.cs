using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public static class EventMemberRequestStatus
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";

    public static readonly string[] All = { Pending, Approved, Rejected };
}

public static class VolunteerOpportunityStatus
{
    public const string Open = "Open";
    public const string Closed = "Closed";

    public static readonly string[] All = { Open, Closed };
}

public class EventFunction
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string Status { get; set; } = "Planning";

    public int CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User? CreatedByUser { get; set; }
    public ICollection<EventActivity> Activities { get; set; } = new List<EventActivity>();
}

public class EventActivity
{
    public int Id { get; set; }
    public int EventFunctionId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string Status { get; set; } = "Planning";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public EventFunction? EventFunction { get; set; }
    public ICollection<EventVolunteerOpportunity> VolunteerOpportunities { get; set; } = new List<EventVolunteerOpportunity>();
}

public class EventVolunteerOpportunity
{
    public int Id { get; set; }
    public int EventActivityId { get; set; }
    public string RoleName { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public int NeededCount { get; set; }
    public int ConfirmedCount { get; set; }
    public string Status { get; set; } = VolunteerOpportunityStatus.Open;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public EventActivity? EventActivity { get; set; }
}

public class EventMemberRequest
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string RequestedPosition { get; set; } = ClubPositions.Member;
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = EventMemberRequestStatus.Pending;

    public int RequestedByUserId { get; set; }
    public int? ReviewedByUserId { get; set; }
    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }

    public User? User { get; set; }
    public User? RequestedByUser { get; set; }
    public User? ReviewedByUser { get; set; }
}
