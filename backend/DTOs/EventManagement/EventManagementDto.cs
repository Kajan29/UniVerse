using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.EventManagement;

public class EventDashboardStatsDto
{
    public int TotalFunctions { get; set; }
    public int UpcomingFunctions { get; set; }
    public int TotalActivities { get; set; }
    public int OpenVolunteerRoles { get; set; }
    public int PendingMemberRequests { get; set; }
}

public class EventFunctionListItemDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int ActivitiesCount { get; set; }
}

public class EventActivityDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string Status { get; set; } = string.Empty;
    public List<EventVolunteerOpportunityDto> VolunteerOpportunities { get; set; } = new();
}

public class EventVolunteerOpportunityDto
{
    public int Id { get; set; }
    public string RoleName { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public int NeededCount { get; set; }
    public int ConfirmedCount { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class EventFunctionDetailDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public List<EventActivityDto> Activities { get; set; } = new();
}

public class CreateEventFunctionDto
{
    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(500)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public DateTime EventDate { get; set; }

    [Required]
    [MaxLength(150)]
    public string Venue { get; set; } = string.Empty;

    public List<CreateEventActivityDto> Activities { get; set; } = new();
}

public class CreateEventActivityDto
{
    [Required]
    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(80)]
    public string Category { get; set; } = string.Empty;

    [MaxLength(400)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public DateTime StartTime { get; set; }

    [Required]
    public DateTime EndTime { get; set; }

    public List<CreateVolunteerOpportunityDto> VolunteerOpportunities { get; set; } = new();
}

public class CreateVolunteerOpportunityDto
{
    [Required]
    [MaxLength(120)]
    public string RoleName { get; set; } = string.Empty;

    [MaxLength(300)]
    public string Notes { get; set; } = string.Empty;

    [Range(1, 200)]
    public int NeededCount { get; set; }
}

public class EventMemberRequestItemDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string RequestedPosition { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime RequestedAt { get; set; }
}

public class CreateEventMemberRequestDto
{
    [Required]
    public int UserId { get; set; }

    [Required]
    public string RequestedPosition { get; set; } = "Member";

    [MaxLength(400)]
    public string Reason { get; set; } = string.Empty;
}

public class ReviewEventMemberRequestDto
{
    [Required]
    public bool Approve { get; set; }
}

public class EventClubMemberDto
{
    public int MembershipId { get; set; }
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Department { get; set; }
    public string Position { get; set; } = string.Empty;
    public string PositionDisplayName { get; set; } = string.Empty;
    public bool IsLeadership { get; set; }
    public DateTime JoinedAt { get; set; }
    public DateTime? PositionUpdatedAt { get; set; }
}

public class EventUserSearchItemDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Department { get; set; }
    public bool AlreadyMember { get; set; }
    public bool HasPendingRequest { get; set; }
}

public class UpdateEventMemberPositionDto
{
    [Required]
    public string Position { get; set; } = "Member";
}

public class EventMemberSummaryDto
{
    public int TotalMembers { get; set; }
    public int LeadershipCount { get; set; }
    public int RegularMemberCount { get; set; }
    public int PendingRequests { get; set; }
    public EventClubMemberDto? President { get; set; }
    public EventClubMemberDto? VicePresident { get; set; }
    public EventClubMemberDto? Secretary { get; set; }
    public EventClubMemberDto? Treasurer { get; set; }
    public bool PresidentAvailable { get; set; }
    public bool VicePresidentAvailable { get; set; }
    public bool SecretaryAvailable { get; set; }
    public bool TreasurerAvailable { get; set; }
}
