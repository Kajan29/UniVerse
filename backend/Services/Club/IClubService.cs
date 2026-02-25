using UniVerse.Api.DTOs.Club;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Club;

public interface IClubService
{
    Task<ServiceResult<List<ClubDto>>> GetAllClubsAsync();
    Task<ServiceResult<ClubDto>> GetClubByIdAsync(int id);
    Task<ServiceResult<ClubDto>> CreateClubAsync(CreateClubDto dto, int adminId);
    Task<ServiceResult<ClubDto>> UpdateClubAsync(int id, UpdateClubDto dto, int adminId);
    Task<ServiceResult> DeleteClubAsync(int id, int adminId);
    Task<ServiceResult> AssignMemberAsync(AssignClubMemberDto dto, int adminId);
    Task<ServiceResult> RemoveMemberAsync(int studentId, int clubId, int adminId);
    Task<ServiceResult> UpdatePositionAsync(UpdateClubPositionDto dto, int adminId);
    Task<ServiceResult<List<ClubMemberDto>>> GetClubMembersAsync(int clubId);
}
