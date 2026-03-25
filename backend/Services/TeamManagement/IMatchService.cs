using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface IMatchService
{
    Task<MatchResponseDto> CreateMatchAsync(CreateMatchDto dto);
    Task<List<MatchResponseDto>> GetTeamMatchesAsync(int teamId, int actorUserId);
}
