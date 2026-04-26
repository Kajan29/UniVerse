using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.EventManagement;

public class EventDashboardStatsDto
{
    public int TotalFunctions { get; set; }
    public int UpcomingFunctions { get; set; }
    public int TotalActivities { get; set; }
    public int OpenVolunteerRoles { get; set; }
    public int PendingMemberRequests { get; set; }
    public int TotalRegistrations { get; set; }
    public int FeaturedEvents { get; set; }
}

// Public event for landing page (used by visitors)
public class PublicEventDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public string? ThumbnailUrl { get; set; }
    public int MaxAttendees { get; set; }
    public int CurrentAttendees { get; set; }
    public int AvailableSeats => MaxAttendees > 0 ? MaxAttendees - CurrentAttendees : -1; // -1 = unlimited
    public bool RegistrationRequired { get; set; }
    public bool RegistrationOpen { get; set; }
    public DateTime? RegistrationDeadline { get; set; }
    public bool IsFeatured { get; set; }
}

public class EventFunctionListItemDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public string? ThumbnailUrl { get; set; }
    public int MaxAttendees { get; set; }
    public int CurrentAttendees { get; set; }
    public bool RegistrationRequired { get; set; }
    public DateTime? RegistrationDeadline { get; set; }
    public bool IsFeatured { get; set; }
    public bool IsPublic { get; set; }
    public bool ShowOnHomePage { get; set; }
    public int ActivitiesCount { get; set; }
}

public class EventActivityDto
{
    public int Id { get; set; }
    public int EventFunctionId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string Status { get; set; } = string.Empty;
    public string ActivityType { get; set; } = "Group";
    public int MaxParticipants { get; set; }
    public int CurrentParticipants { get; set; }
    public List<EventVolunteerOpportunityDto> VolunteerOpportunities { get; set; } = new();
    public List<ActivityParticipantDto> Participants { get; set; } = new();
}

public class ActivityParticipantDto
{
    public int Id { get; set; }
    public int ActivityId { get; set; }
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public DateTime JoinedAt { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Notes { get; set; }
}

public class ActivityParticipationStatusDto
{
    public bool IsParticipant { get; set; }
    public bool HasPendingRequest { get; set; }
    public string? Status { get; set; }
}

public class EventVolunteerOpportunityDto
{
    public int Id { get; set; }
    public string RoleName { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public int NeededCount { get; set; }
    public int ConfirmedCount { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Purpose { get; set; }
    public int? EstimatedHours { get; set; }
}

public class EventFunctionDetailDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public string? ThumbnailUrl { get; set; }
    public string? CloudinaryPublicId { get; set; }
    public int MaxAttendees { get; set; }
    public int CurrentAttendees { get; set; }
    public bool RegistrationRequired { get; set; }
    public DateTime? RegistrationDeadline { get; set; }
    public bool IsFeatured { get; set; }
    public bool IsPublic { get; set; }
    public bool ShowOnHomePage { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public List<EventActivityDto> Activities { get; set; } = new();
    public List<EventRegistrationDto> Registrations { get; set; } = new();
}

public class HomePageRequestHighlightDto
{
    public string Id { get; set; } = string.Empty;
    public string RequestType { get; set; } = string.Empty;
    public int EventId { get; set; }
    public string EventName { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? EventImageUrl { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime StartsAt { get; set; }
    public DateTime? EndsAt { get; set; }
    public int? AvailabilityCount { get; set; }
    public string AvailabilityLabel { get; set; } = string.Empty;
    public string CtaLabel { get; set; } = string.Empty;
}

public class EventRegistrationDto
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public string EventName { get; set; } = string.Empty;
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Notes { get; set; }
    public DateTime RegisteredAt { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? AttendedAt { get; set; }
}

public class EventRegistrationRequestItemDto
{
    public int RegistrationId { get; set; }
    public int EventId { get; set; }
    public string EventName { get; set; } = string.Empty;
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Notes { get; set; }
    public DateTime RequestedAt { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class CreateEventFunctionDto
{
    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public DateTime EventDate { get; set; }

    public DateTime? EndDate { get; set; }

    [Required]
    [MaxLength(150)]
    public string Venue { get; set; } = string.Empty;

    [MaxLength(30)]
    public string Category { get; set; } = "Other";

    [Range(0, 10000)]
    public int MaxAttendees { get; set; } = 0;

    public bool RegistrationRequired { get; set; } = false;

    public DateTime? RegistrationDeadline { get; set; }

    public bool IsFeatured { get; set; } = false;

    public bool IsPublic { get; set; } = true;

    public bool ShowOnHomePage { get; set; } = false;

    public List<CreateEventActivityDto> Activities { get; set; } = new();
}

public class UpdateEventFunctionDto
{
    [MaxLength(150)]
    public string? Name { get; set; }

    [MaxLength(1000)]
    public string? Description { get; set; }

    public DateTime? EventDate { get; set; }

    public DateTime? EndDate { get; set; }

    [MaxLength(150)]
    public string? Venue { get; set; }

    [MaxLength(30)]
    public string? Category { get; set; }

    [MaxLength(30)]
    public string? Status { get; set; }

    [Range(0, 10000)]
    public int? MaxAttendees { get; set; }

    public bool? RegistrationRequired { get; set; }

    public DateTime? RegistrationDeadline { get; set; }

    public bool? IsFeatured { get; set; }

    public bool? IsPublic { get; set; }

    public bool? ShowOnHomePage { get; set; }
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

    [MaxLength(20)]
    public string ActivityType { get; set; } = "Group";

    [Range(0, 1000)]
    public int MaxParticipants { get; set; } = 0;

    public List<CreateVolunteerOpportunityDto> VolunteerOpportunities { get; set; } = new();
}

public class UpdateEventActivityDto
{
    [MaxLength(120)]
    public string? Name { get; set; }

    [MaxLength(80)]
    public string? Category { get; set; }

    [MaxLength(400)]
    public string? Description { get; set; }

    public DateTime? StartTime { get; set; }

    public DateTime? EndTime { get; set; }

    [MaxLength(20)]
    public string? ActivityType { get; set; }

    [Range(0, 1000)]
    public int? MaxParticipants { get; set; }

    [MaxLength(30)]
    public string? Status { get; set; }
}

public class JoinActivityDto
{
    [MaxLength(500)]
    public string? Notes { get; set; }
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

public class SelfJoinRequestDto
{
    [MaxLength(400)]
    public string Reason { get; set; } = string.Empty;
}

public class MyJoinRequestStatusDto
{
    public bool HasPendingRequest { get; set; }
    public bool IsAlreadyMember { get; set; }
    public string? RequestStatus { get; set; }
    public DateTime? RequestedAt { get; set; }
    public string? Reason { get; set; }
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

// Registration DTOs
public class RegisterForEventDto
{
    [MaxLength(500)]
    public string? Notes { get; set; }
}

public class EventRegistrationResponseDto
{
    public int RegistrationId { get; set; }
    public int EventId { get; set; }
    public string EventName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime RegisteredAt { get; set; }
}

// Activity Request DTOs
public class ActivityRequestDto
{
    public int Id { get; set; }
    public int EventFunctionId { get; set; }
    public string EventName { get; set; } = string.Empty;
    public int RequestedByUserId { get; set; }
    public string RequestedByUserName { get; set; } = string.Empty;
    public string RequestedByUserEmail { get; set; } = string.Empty;
    public string ActivityName { get; set; } = string.Empty;
    public string ActivityCategory { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string ActivityType { get; set; } = "Group";
    public int MaxParticipants { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? ReviewNotes { get; set; }
    public int? ReviewedByUserId { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateActivityRequestDto
{
    [Required]
    [MaxLength(120)]
    public string ActivityName { get; set; } = string.Empty;

    [Required]
    [MaxLength(80)]
    public string ActivityCategory { get; set; } = string.Empty;

    [MaxLength(400)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public DateTime StartTime { get; set; }

    [Required]
    public DateTime EndTime { get; set; }

    [MaxLength(20)]
    public string ActivityType { get; set; } = "Group";

    [Range(0, 1000)]
    public int MaxParticipants { get; set; } = 0;
}

public class ReviewActivityRequestDto
{
    [Required]
    public bool Approve { get; set; }

    [MaxLength(400)]
    public string? ReviewNotes { get; set; }
}

// Volunteer Opportunity Requirement DTOs
public class VolunteerOpportunityRequirementDto
{
    public int Id { get; set; }
    public string RequirementName { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public bool IsOptional { get; set; }
}

public class CreateVolunteerRequirementDto
{
    [Required]
    [MaxLength(120)]
    public string RequirementName { get; set; } = string.Empty;

    [MaxLength(300)]
    public string Description { get; set; } = string.Empty;

    [MaxLength(30)]
    public string Type { get; set; } = "Skill";

    public bool IsOptional { get; set; } = false;
}

// Updated Volunteer Opportunity DTO with requirements
public class EventVolunteerOpportunityDetailDto : EventVolunteerOpportunityDto
{
    public string? Purpose { get; set; }
    public int? EstimatedHours { get; set; }
    public List<VolunteerOpportunityRequirementDto> Requirements { get; set; } = new();
}

public class CreateVolunteerOpportunityDetailDto : CreateVolunteerOpportunityDto
{
    public string? Purpose { get; set; }
    public int? EstimatedHours { get; set; }
    public List<CreateVolunteerRequirementDto> Requirements { get; set; } = new();
}

public class MarkAttendanceDto
{
    [Required]
    public int RegistrationId { get; set; }

    public bool Attended { get; set; } = true;
}

public class ReviewEventRegistrationRequestDto
{
    [Required]
    public bool Approve { get; set; }

    [MaxLength(500)]
    public string? ReviewMessage { get; set; }

    public DateTime? MeetingTime { get; set; }

    [MaxLength(200)]
    public string? MeetingLocation { get; set; }

    [MaxLength(500)]
    public string? MeetingNotes { get; set; }

    [MaxLength(500)]
    public string? ArrivalInstructions { get; set; }
}

// Categories response
public class EventCategoriesDto
{
    public List<string> Categories { get; set; } = new();
}

// Volunteer DTOs
public class VolunteerOpportunityListDto
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public string EventName { get; set; } = string.Empty;
    public int ActivityId { get; set; }
    public string ActivityName { get; set; } = string.Empty;
    public string RoleName { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public int NeededCount { get; set; }
    public int ConfirmedCount { get; set; }
    public string Status { get; set; } = string.Empty;
    public List<VolunteerApplicationDto> Applications { get; set; } = new();
}

public class VolunteerApplicationDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Notes { get; set; }
    public DateTime AppliedAt { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class PublicVolunteerOpportunityDto
{
    public int Id { get; set; }
    public int ActivityId { get; set; }
    public string ActivityName { get; set; } = string.Empty;
    public string RoleName { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public int NeededCount { get; set; }
    public int ConfirmedCount { get; set; }
    public int AvailableSlots { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class ApplyForVolunteerDto
{
    [MaxLength(500)]
    public string? Notes { get; set; }
}

public class ReviewVolunteerApplicationDto
{
    [Required]
    public bool Approve { get; set; }

    [MaxLength(500)]
    public string? ReviewMessage { get; set; }

    public DateTime? MeetingTime { get; set; }

    [MaxLength(200)]
    public string? MeetingLocation { get; set; }

    [MaxLength(500)]
    public string? MeetingNotes { get; set; }

    [MaxLength(500)]
    public string? ArrivalInstructions { get; set; }
}

// Event-Level Volunteer Service DTOs
public class EventVolunteerServiceDto
{
    public int Id { get; set; }
    public int EventFunctionId { get; set; }
    public string ServiceType { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int VolunteersNeeded { get; set; }
    public int VolunteersConfirmed { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public int? EstimatedHours { get; set; }
    public string? SpecialRequirements { get; set; }
    public DateTime CreatedAt { get; set; }
    public int CreatedByUserId { get; set; }
}

public class EventVolunteerServiceDetailDto : EventVolunteerServiceDto
{
    public List<EventVolunteerServiceApplicationDto> Applications { get; set; } = new();
}

public class CreateEventVolunteerServiceDto
{
    [Required]
    [MaxLength(50)]
    public string ServiceType { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(500)]
    public string Description { get; set; } = string.Empty;

    [Required]
    [Range(1, 1000)]
    public int VolunteersNeeded { get; set; }

    public DateTime? StartTime { get; set; }
    public DateTime? EndTime { get; set; }

    [Range(1, 200)]
    public int? EstimatedHours { get; set; }

    [MaxLength(400)]
    public string? SpecialRequirements { get; set; }
}

public class UpdateEventVolunteerServiceDto
{
    [MaxLength(100)]
    public string? Title { get; set; }

    [MaxLength(500)]
    public string? Description { get; set; }

    [Range(1, 1000)]
    public int? VolunteersNeeded { get; set; }

    public DateTime? StartTime { get; set; }
    public DateTime? EndTime { get; set; }

    [Range(1, 200)]
    public int? EstimatedHours { get; set; }

    [MaxLength(400)]
    public string? SpecialRequirements { get; set; }

    [MaxLength(20)]
    public string? Status { get; set; }
}

public class EventVolunteerServiceApplicationDto
{
    public int Id { get; set; }
    public int EventVolunteerServiceId { get; set; }
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string? StudentId { get; set; }
    public string? Notes { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime AppliedAt { get; set; }
    public int? ReviewedByUserId { get; set; }
    public DateTime? ReviewedAt { get; set; }
}

public class ApplyForEventVolunteerServiceDto
{
    [MaxLength(500)]
    public string? Notes { get; set; }
}

public class ReviewEventVolunteerServiceApplicationDto
{
    [Required]
    public bool Approve { get; set; }

    [MaxLength(500)]
    public string? ReviewMessage { get; set; }

    public DateTime? MeetingTime { get; set; }

    [MaxLength(200)]
    public string? MeetingLocation { get; set; }

    [MaxLength(500)]
    public string? MeetingNotes { get; set; }

    [MaxLength(500)]
    public string? ArrivalInstructions { get; set; }
}
