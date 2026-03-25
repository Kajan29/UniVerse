using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface IJoinRequestService
{
    Task<JoinRequestResponseDto> CreateRequestAsync(CreateJoinRequestDto dto);
    Task<List<JoinRequestResponseDto>> GetTeamRequestsAsync(int teamId, int actorUserId);
    Task<List<JoinRequestResponseDto>> GetRequestsByPhoneAsync(string phone);
    Task ApproveAsync(int requestId, int actorUserId);
    Task RejectAsync(int requestId, int actorUserId);
}
