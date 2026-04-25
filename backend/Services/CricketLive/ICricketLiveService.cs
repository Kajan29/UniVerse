using UniVerse.Api.DTOs.CricketLive;

namespace UniVerse.Api.Services.CricketLive;

public interface ICricketLiveService
{
    Task<IReadOnlyList<CricketMatchDto>> GetLiveMatchesAsync(
        string? sourceType = null,
        string? sourceId = null,
        CancellationToken cancellationToken = default);
    Task<CricketMatchDetailsDto?> GetMatchDetailsAsync(string matchId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CricketMatchDto>> GetUpcomingMatchesAsync(
        string? sourceType = null,
        string? sourceId = null,
        CancellationToken cancellationToken = default);
    Task<CricketDashboardResponseDto> GetDashboardAsync(
        string? sourceType = null,
        string? sourceId = null,
        CancellationToken cancellationToken = default);
    Task<CricketSearchResponseDto> SearchTeamsAndPlayersAsync(string query, CancellationToken cancellationToken = default);
}
