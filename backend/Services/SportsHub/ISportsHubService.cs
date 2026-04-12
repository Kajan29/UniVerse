using UniVerse.Api.DTOs.SportsHub;

namespace UniVerse.Api.Services.SportsHub;

public interface ISportsHubService
{
    Task<List<SportCardDto>> GetSportsAsync();
    Task<SportDetailsDto?> GetSportDetailsAsync(int sportId);
    Task<MatchDetailsDto?> GetMatchDetailsAsync(int matchId);
    Task<List<TeamSummaryDto>> GetTeamsBySportAsync(int sportId);
    Task<TeamDetailsDto?> GetTeamDetailsAsync(int teamId);
    Task<PlayerPerformanceSummaryDto?> GetPlayerPerformanceAsync(int playerId);

    Task<SportCardDto> CreateSportAsync(CreateSportRequest request);
    Task<TeamSummaryDto> CreateTeamAsync(CreateTeamRequest request);
    Task<object> CreatePlayerAsync(CreatePlayerRequest request);
    Task<MatchListItemDto> CreateMatchAsync(CreateMatchRequest request);
    Task<StatEntryDto> UpsertPlayerStatAsync(UpsertPlayerStatRequest request);
}
