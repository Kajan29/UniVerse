using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface IPointsService
{
    Task AssignPointsAsync(AssignPointsDto dto);
    Task<List<LeaderboardItemDto>> GetLeaderboardAsync(int teamId, int actorUserId);
}
