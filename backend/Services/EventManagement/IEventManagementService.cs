using UniVerse.Api.DTOs.EventManagement;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.EventManagement;

public interface IEventManagementService
{
    Task<ServiceResult<EventDashboardStatsDto>> GetDashboardStatsAsync();
    Task<ServiceResult<List<EventFunctionListItemDto>>> GetFunctionsAsync();
    Task<ServiceResult<EventFunctionDetailDto>> GetFunctionAsync(int functionId);
    Task<ServiceResult<EventFunctionDetailDto>> CreateFunctionAsync(CreateEventFunctionDto dto, int createdByUserId);

    Task<ServiceResult<List<EventMemberRequestItemDto>>> GetPendingMemberRequestsAsync();
    Task<ServiceResult<EventMemberRequestItemDto>> CreateMemberRequestAsync(CreateEventMemberRequestDto dto, int requestedByUserId);
    Task<ServiceResult> ReviewMemberRequestAsync(int requestId, bool approve, int reviewedByUserId);

    Task<ServiceResult<List<EventClubMemberDto>>> GetClubMembersAsync();
    Task<ServiceResult<List<EventUserSearchItemDto>>> SearchUsersAsync(string query);

    // Member management
    Task<ServiceResult<EventMemberSummaryDto>> GetMemberSummaryAsync();
    Task<ServiceResult<EventClubMemberDto>> UpdateMemberPositionAsync(int membershipId, string newPosition, int updatedByUserId);
    Task<ServiceResult> RemoveMemberAsync(int membershipId, int removedByUserId);
}
