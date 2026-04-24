using UniVerse.Api.DTOs.CricketLive;

namespace UniVerse.Api.Services.CricketLive;

public interface ICricketLiveService
{
    Task<IReadOnlyList<CricketMatchDto>> GetLiveMatchesAsync(CancellationToken cancellationToken = default);
    Task<CricketMatchDetailsDto?> GetMatchDetailsAsync(string matchId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CricketMatchDto>> GetUpcomingMatchesAsync(CancellationToken cancellationToken = default);
    Task<CricketSearchResponseDto> SearchTeamsAndPlayersAsync(string query, CancellationToken cancellationToken = default);
}
