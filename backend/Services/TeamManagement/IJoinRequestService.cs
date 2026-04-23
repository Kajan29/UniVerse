using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface IJoinRequestService
{
    Task<JoinRequestResponseDto> SubmitRequestAsync(int studentUserId, SubmitJoinRequestDto dto);
    Task<List<JoinRequestResponseDto>> GetPendingRequestsForPresidentAsync(int presidentUserId, int teamId);
    Task<List<JoinRequestResponseDto>> GetMyRequestsAsync(int studentUserId);
    Task ApproveAsync(int requestId, int presidentUserId);
    Task RejectAsync(int requestId, int presidentUserId, string? reason);
}
