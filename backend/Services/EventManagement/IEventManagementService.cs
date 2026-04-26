using UniVerse.Api.DTOs.EventManagement;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.EventManagement;

public interface IEventManagementService
{
    // Dashboard
    Task<ServiceResult<EventDashboardStatsDto>> GetDashboardStatsAsync();

    // Event Functions (Admin/Club)
    Task<ServiceResult<List<EventFunctionListItemDto>>> GetFunctionsAsync();
    Task<ServiceResult<EventFunctionDetailDto>> GetFunctionAsync(int functionId);
    Task<ServiceResult<EventFunctionDetailDto>> CreateFunctionAsync(CreateEventFunctionDto dto, int createdByUserId);
    Task<ServiceResult<EventFunctionDetailDto>> UpdateFunctionAsync(int functionId, UpdateEventFunctionDto dto, int updatedByUserId);
    Task<ServiceResult> DeleteFunctionAsync(int functionId, int deletedByUserId);
    Task<ServiceResult<EventFunctionDetailDto>> UpdateFunctionImageAsync(int functionId, string imageUrl, string? thumbnailUrl, string publicId);

    // Public Events (Landing Page)
    Task<ServiceResult<List<PublicEventDto>>> GetPublicEventsAsync(string? category = null, string? search = null);
    Task<ServiceResult<PublicEventDto>> GetPublicEventAsync(int eventId);
    Task<ServiceResult<List<PublicEventDto>>> GetFeaturedEventsAsync();
    Task<ServiceResult<List<PublicEventDto>>> GetPastEventsAsync(int count = 10);
    Task<ServiceResult<List<string>>> GetCategoriesAsync();

    // Event Registration
    Task<ServiceResult<EventRegistrationResponseDto>> RegisterForEventAsync(int eventId, int userId, string? notes = null);
    Task<ServiceResult> CancelRegistrationAsync(int eventId, int userId);
    Task<ServiceResult<bool>> IsUserRegisteredAsync(int eventId, int userId);
    Task<ServiceResult<List<EventRegistrationRequestItemDto>>> GetPendingRegistrationRequestsAsync();
    Task<ServiceResult> ReviewRegistrationRequestAsync(int registrationId, ReviewEventRegistrationRequestDto dto, int reviewedByUserId);
    Task<ServiceResult<List<EventRegistrationDto>>> GetEventRegistrationsAsync(int eventId);
    Task<ServiceResult> MarkAttendanceAsync(int registrationId, bool attended, int markedByUserId);

    // Member Requests
    Task<ServiceResult<List<EventMemberRequestItemDto>>> GetPendingMemberRequestsAsync();
    Task<ServiceResult<EventMemberRequestItemDto>> CreateMemberRequestAsync(CreateEventMemberRequestDto dto, int requestedByUserId);
    Task<ServiceResult> ReviewMemberRequestAsync(int requestId, bool approve, int reviewedByUserId);

    // Self Join Request (Student-facing)
    Task<ServiceResult<EventMemberRequestItemDto>> SelfJoinRequestAsync(int userId, string reason);
    Task<ServiceResult<MyJoinRequestStatusDto>> GetMyJoinRequestStatusAsync(int userId);

    // Club Members
    Task<ServiceResult<List<EventClubMemberDto>>> GetClubMembersAsync();
    Task<ServiceResult<List<EventUserSearchItemDto>>> SearchUsersAsync(string query);

    // Member Management
    Task<ServiceResult<EventMemberSummaryDto>> GetMemberSummaryAsync();
    Task<ServiceResult<EventClubMemberDto>> UpdateMemberPositionAsync(int membershipId, string newPosition, int updatedByUserId);
    Task<ServiceResult> RemoveMemberAsync(int membershipId, int removedByUserId);

    // Activity Management
    Task<ServiceResult<List<EventActivityDto>>> GetActivitiesAsync(int functionId);
    Task<ServiceResult<EventActivityDto>> GetActivityAsync(int activityId);
    Task<ServiceResult<EventActivityDto>> CreateActivityAsync(int functionId, CreateEventActivityDto dto);
    Task<ServiceResult<EventActivityDto>> UpdateActivityAsync(int activityId, UpdateEventActivityDto dto);
    Task<ServiceResult> DeleteActivityAsync(int activityId);

    // Activity Participation
    Task<ServiceResult<ActivityParticipantDto>> JoinActivityAsync(int activityId, int userId, string? notes = null);
    Task<ServiceResult> LeaveActivityAsync(int activityId, int userId);
    Task<ServiceResult<List<ActivityParticipantDto>>> GetActivityParticipantsAsync(int activityId);
    Task<ServiceResult<bool>> IsUserParticipantAsync(int activityId, int userId);
    Task<ServiceResult<ActivityParticipationStatusDto>> GetActivityParticipationStatusAsync(int activityId, int userId);
    Task<ServiceResult> ReviewActivityParticipantAsync(int activityId, int participantId, ReviewEventRegistrationRequestDto dto, int reviewedByUserId);

    // Volunteer Management
    Task<ServiceResult<List<VolunteerOpportunityListDto>>> GetAllVolunteerOpportunitiesAsync();
    Task<ServiceResult<EventVolunteerOpportunityDto>> AddVolunteerOpportunityAsync(int activityId, CreateVolunteerOpportunityDto dto);
    Task<ServiceResult> DeleteVolunteerOpportunityAsync(int opportunityId);
    Task<ServiceResult<List<PublicVolunteerOpportunityDto>>> GetPublicVolunteerOpportunitiesAsync(int eventId);
    Task<ServiceResult> ApplyForVolunteerAsync(int opportunityId, int userId, string? notes = null);
    Task<ServiceResult> ReviewVolunteerApplicationAsync(int applicationId, ReviewVolunteerApplicationDto dto, int reviewedByUserId);

    // Event-level volunteer services
    Task<ServiceResult<List<EventVolunteerServiceDetailDto>>> GetEventVolunteerServicesAsync(int eventId);
    Task<ServiceResult<EventVolunteerServiceDetailDto>> CreateEventVolunteerServiceAsync(int eventId, CreateEventVolunteerServiceDto dto, int createdByUserId);
    Task<ServiceResult> DeleteEventVolunteerServiceAsync(int serviceId);
    Task<ServiceResult> ApplyForEventVolunteerServiceAsync(int serviceId, int userId, string? notes = null);
    Task<ServiceResult> ReviewEventVolunteerServiceApplicationAsync(int applicationId, ReviewEventVolunteerServiceApplicationDto dto, int reviewedByUserId);
}
