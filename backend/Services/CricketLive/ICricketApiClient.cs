using System.Text.Json;

namespace UniVerse.Api.Services.CricketLive;

public interface ICricketApiClient
{
    Task<JsonDocument> GetLiveMatchesRawAsync(CancellationToken cancellationToken = default);
    Task<JsonDocument> GetMatchDetailsRawAsync(string matchId, CancellationToken cancellationToken = default);
    Task<JsonDocument> GetUpcomingMatchesRawAsync(CancellationToken cancellationToken = default);
    Task<JsonDocument> SearchTeamsRawAsync(string query, CancellationToken cancellationToken = default);
    Task<JsonDocument> SearchPlayersRawAsync(string query, CancellationToken cancellationToken = default);
}
