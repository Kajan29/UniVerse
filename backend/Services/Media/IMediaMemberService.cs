using UniVerse.Api.DTOs.Media;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Media;

public interface IMediaMemberService
{
    Task<ServiceResult<List<MediaClubMemberDto>>> GetClubMembersAsync();
    Task<ServiceResult<List<MediaUserSearchItemDto>>> SearchUsersAsync(string query);
    Task<ServiceResult<List<MediaMemberRequestItemDto>>> GetPendingMemberRequestsAsync();
    Task<ServiceResult<MediaMemberRequestItemDto>> CreateMemberRequestAsync(CreateMediaMemberRequestDto dto, int requestedByUserId);
    Task<ServiceResult> ReviewMemberRequestAsync(int requestId, bool approve, int reviewedByUserId);
    Task<ServiceResult<MediaMemberSummaryDto>> GetMemberSummaryAsync();
    Task<ServiceResult<MediaClubMemberDto>> UpdateMemberPositionAsync(int membershipId, string newPosition, int updatedByUserId);
    Task<ServiceResult> RemoveMemberAsync(int membershipId, int removedByUserId);
    Task<ServiceResult<MediaMemberRequestItemDto>> StudentRequestToJoinAsync(int userId, string reason);
}
