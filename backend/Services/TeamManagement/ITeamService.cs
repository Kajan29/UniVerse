using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface ITeamService
{
    Task<TeamResponseDto> CreateTeamAsync(CreateTeamDto dto);
    Task<List<TeamResponseDto>> GetAllTeamsAsync();
    Task<List<TeamResponseDto>> GetTeamsForUserAsync(int actorUserId);
    Task<TeamResponseDto?> GetTeamByIdAsync(int teamId, int actorUserId);
    Task<List<TeamMemberResponseDto>> GetTeamMembersAsync(int teamId, int actorUserId);
    Task AddMemberAsync(int teamId, AddMemberDto dto);
    Task RemoveMemberAsync(int teamId, int userId, int actorUserId);
    Task AssignCaptainAsync(int teamId, AssignTeamRoleDto dto);
    Task AssignCoachAsync(int teamId, AssignTeamRoleDto dto);
}
