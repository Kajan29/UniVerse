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
    public ICollection<EventVolunteerService> VolunteerServices { get; set; } = new List<EventVolunteerService>();
    public ICollection<ActivityRequest> ActivityRequests { get; set; } = new List<ActivityRequest>();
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
    public string? Purpose { get; set; } = string.Empty; // Purpose of the volunteer role
    public int? EstimatedHours { get; set; } // Estimated hours for the volunteer role

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public EventActivity? EventActivity { get; set; }
    public ICollection<EventVolunteerApplication> Applications { get; set; } = new List<EventVolunteerApplication>();
    public ICollection<VolunteerOpportunityRequirement> Requirements { get; set; } = new List<VolunteerOpportunityRequirement>();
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

// Activity Request Status
public static class ActivityRequestStatus
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";

    public static readonly string[] All = { Pending, Approved, Rejected };
}

// Activity Request - User requests to create or suggest an activity
public class ActivityRequest
{
    public int Id { get; set; }
    public int EventFunctionId { get; set; }
    public int RequestedByUserId { get; set; }
    public string ActivityName { get; set; } = string.Empty;
    public string ActivityCategory { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string ActivityType { get; set; } = Models.ActivityType.Group; // Solo or Group
    public int MaxParticipants { get; set; } = 0; // 0 = unlimited
    public string Status { get; set; } = ActivityRequestStatus.Pending;
    
    public int? ReviewedByUserId { get; set; }
    public string? ReviewNotes { get; set; }
    public int? CreatedActivityId { get; set; } // References the EventActivity if approved

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }

    public EventFunction? EventFunction { get; set; }
    public User? RequestedByUser { get; set; }
    public User? ReviewedByUser { get; set; }
    public EventActivity? CreatedActivity { get; set; }
}

// Volunteer Opportunity Requirement - Sub-forms for specific requirements
public class VolunteerOpportunityRequirement
{
    public int Id { get; set; }
    public int VolunteerOpportunityId { get; set; }
    public string RequirementName { get; set; } = string.Empty; // e.g., "First Aid Certification", "Age 18+"
    public string Description { get; set; } = string.Empty;
    public string Type { get; set; } = "Skill"; // Skill, Certification, Age, Equipment, etc.
    public bool IsOptional { get; set; } = false;

    public EventVolunteerOpportunity? EventVolunteerOpportunity { get; set; }
}

// Event-Level Volunteer Service Status
public static class EventVolunteerServiceStatus
{
    public const string Open = "Open";
    public const string Closed = "Closed";
    public const string Filled = "Filled";

    public static readonly string[] All = { Open, Closed, Filled };
}

// Service Types for event volunteer needs
public static class EventVolunteerServiceType
{
    public const string Security = "Security";
    public const string Setup = "Setup & Logistics";
    public const string Coordination = "Coordination";
    public const string Registration = "Registration Desk";
    public const string Catering = "Catering & Food";
    public const string Technical = "Technical Support";
    public const string Photography = "Photography & Media";
    public const string Cleanup = "Cleanup & Teardown";
    public const string Medical = "Medical Support";
    public const string Transportation = "Transportation";
    public const string Other = "Other";

    public static readonly string[] All = {
        Security, Setup, Coordination, Registration, Catering,
        Technical, Photography, Cleanup, Medical, Transportation, Other
    };
}

// Event-Level Volunteer Service Request
public class EventVolunteerService
{
    public int Id { get; set; }
    public int EventFunctionId { get; set; }
    public string ServiceType { get; set; } = EventVolunteerServiceType.Other; // Security, Logistics, Setup, etc.
    public string Title { get; set; } = string.Empty; // e.g., "Security Team Lead"
    public string Description { get; set; } = string.Empty;
    public int VolunteersNeeded { get; set; } // How many volunteers needed
    public int VolunteersConfirmed { get; set; } = 0;
    public string Status { get; set; } = EventVolunteerServiceStatus.Open;
    public DateTime? StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public int? EstimatedHours { get; set; }
    public string? SpecialRequirements { get; set; } // Requirements or qualifications needed
    public int CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public EventFunction? EventFunction { get; set; }
    public User? CreatedByUser { get; set; }
    public ICollection<EventVolunteerServiceApplication> Applications { get; set; } = new List<EventVolunteerServiceApplication>();
}

// Volunteer Application for Event Service
public class EventVolunteerServiceApplication
{
    public int Id { get; set; }
    public int EventVolunteerServiceId { get; set; }
    public int UserId { get; set; }
    public string? Notes { get; set; }
    public string Status { get; set; } = EventVolunteerApplicationStatus.Pending; // Pending, Approved, Rejected
    public DateTime AppliedAt { get; set; } = DateTime.UtcNow;
    public int? ReviewedByUserId { get; set; }
    public DateTime? ReviewedAt { get; set; }

    public EventVolunteerService? EventVolunteerService { get; set; }
    public User? User { get; set; }
    public User? ReviewedByUser { get; set; }
}
