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

public static class EventVolunteerApplicationStatus
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";

    public static readonly string[] All = { Pending, Approved, Rejected };
}

public static class EventRegistrationStatus
{
    public const string Pending = "Pending";
    public const string Registered = "Registered";
    public const string Attended = "Attended";
    public const string NoShow = "NoShow";
    public const string Rejected = "Rejected";
    public const string Cancelled = "Cancelled";

    public static readonly string[] All = { Pending, Registered, Attended, NoShow, Rejected, Cancelled };
}

public static class EventFunctionStatus
{
    public const string Planning = "Planning";
    public const string Open = "Open";
    public const string Closed = "Closed";
    public const string Completed = "Completed";
    public const string Cancelled = "Cancelled";

    public static readonly string[] All = { Planning, Open, Closed, Completed, Cancelled };
}

public static class EventCategory
{
    public const string Academic = "Academic";
    public const string Cultural = "Cultural";
    public const string Sports = "Sports";
    public const string Club = "Club";
    public const string Workshops = "Workshops";
    public const string Social = "Social";
    public const string Career = "Career";
    public const string Other = "Other";

    public static readonly string[] All = { Academic, Cultural, Sports, Club, Workshops, Social, Career, Other };
}

public class EventFunction
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string Status { get; set; } = EventFunctionStatus.Planning;
    public string Category { get; set; } = EventCategory.Other;

    // Image fields (Cloudinary)
    public string? ImageUrl { get; set; }
    public string? CloudinaryPublicId { get; set; }
    public string? ThumbnailUrl { get; set; }

    // Registration/Capacity fields
    public int MaxAttendees { get; set; } = 0; // 0 = unlimited
    public bool RegistrationRequired { get; set; } = false;
    public DateTime? RegistrationDeadline { get; set; }
    public bool IsFeatured { get; set; } = false;
    public bool IsPublic { get; set; } = true;
    public bool ShowOnHomePage { get; set; } = false; // Admin controls if event appears on home page

    public int CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public User? CreatedByUser { get; set; }
    public ICollection<EventActivity> Activities { get; set; } = new List<EventActivity>();
    public ICollection<EventRegistration> Registrations { get; set; } = new List<EventRegistration>();
}

public class EventRegistration
{
    public int Id { get; set; }
    public int EventFunctionId { get; set; }
    public int UserId { get; set; }
    public DateTime RegisteredAt { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = EventRegistrationStatus.Pending;
    public DateTime? AttendedAt { get; set; }
    public string? Notes { get; set; }

    public EventFunction? EventFunction { get; set; }
    public User? User { get; set; }
}

public static class ActivityType
{
    public const string Group = "Group";
    public const string Single = "Single";

    public static readonly string[] All = { Group, Single };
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

    // New fields for activity type and participants
    public string ActivityType { get; set; } = Models.ActivityType.Group;
    public int MaxParticipants { get; set; } = 0; // 0 = unlimited

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public EventFunction? EventFunction { get; set; }
    public ICollection<EventVolunteerOpportunity> VolunteerOpportunities { get; set; } = new List<EventVolunteerOpportunity>();
    public ICollection<ActivityParticipant> Participants { get; set; } = new List<ActivityParticipant>();
}

public class ActivityParticipant
{
    public int Id { get; set; }
    public int EventActivityId { get; set; }
    public int UserId { get; set; }
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "Joined"; // Joined, Cancelled
    public string? Notes { get; set; }

    public EventActivity? EventActivity { get; set; }
    public User? User { get; set; }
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
    public ICollection<EventVolunteerApplication> Applications { get; set; } = new List<EventVolunteerApplication>();
}

public class EventVolunteerApplication
{
    public int Id { get; set; }
    public int EventVolunteerOpportunityId { get; set; }
    public int UserId { get; set; }
    public string? Notes { get; set; }
    public string Status { get; set; } = EventVolunteerApplicationStatus.Pending;
    public DateTime AppliedAt { get; set; } = DateTime.UtcNow;
    public int? ReviewedByUserId { get; set; }
    public DateTime? ReviewedAt { get; set; }

    public EventVolunteerOpportunity? EventVolunteerOpportunity { get; set; }
    public User? User { get; set; }
    public User? ReviewedByUser { get; set; }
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
