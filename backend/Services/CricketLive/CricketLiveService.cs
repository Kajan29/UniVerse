using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using UniVerse.Api.DTOs.CricketLive;

namespace UniVerse.Api.Services.CricketLive;

public class CricketLiveService : ICricketLiveService
{
    private readonly ICricketApiClient _apiClient;
    private readonly IMemoryCache _cache;
    private readonly CricketApiOptions _options;
    private readonly ILogger<CricketLiveService> _logger;

    public CricketLiveService(
        ICricketApiClient apiClient,
        IMemoryCache cache,
        IOptions<CricketApiOptions> options,
        ILogger<CricketLiveService> logger)
    {
        _apiClient = apiClient;
        _cache = cache;
        _logger = logger;
        _options = options.Value;
    }

    public async Task<IReadOnlyList<CricketMatchDto>> GetLiveMatchesAsync(CancellationToken cancellationToken = default)
    {
        return await _cache.GetOrCreateAsync(
                "cricket-live:matches",
                async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(Math.Max(10, _options.LiveCacheSeconds));
                    using var payload = await _apiClient.GetLiveMatchesRawAsync(cancellationToken);
                    return MapMatches(payload.RootElement, includeLiveOnly: true);
                })
            ?? [];
    }

    public async Task<CricketMatchDetailsDto?> GetMatchDetailsAsync(string matchId, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(matchId))
        {
            return null;
        }

        var cacheKey = $"cricket-live:details:{matchId}";

        return await _cache.GetOrCreateAsync(
            cacheKey,
            async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(Math.Max(10, _options.MatchDetailsCacheSeconds));
                using var payload = await _apiClient.GetMatchDetailsRawAsync(matchId, cancellationToken);

                var matchElement = ResolveSingleMatch(payload.RootElement);
                if (!matchElement.HasValue)
                {
                    return null;
                }

                return MapMatchDetails(matchElement.Value);
            });
    }

    public async Task<IReadOnlyList<CricketMatchDto>> GetUpcomingMatchesAsync(CancellationToken cancellationToken = default)
    {
        return await _cache.GetOrCreateAsync(
                "cricket-live:upcoming",
                async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(Math.Max(30, _options.UpcomingCacheSeconds));
                    using var payload = await _apiClient.GetUpcomingMatchesRawAsync(cancellationToken);
                    return MapMatches(payload.RootElement, includeLiveOnly: false);
                })
            ?? [];
    }

    public async Task<CricketSearchResponseDto> SearchTeamsAndPlayersAsync(string query, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(query))
        {
            return new CricketSearchResponseDto();
        }

        var normalizedQuery = query.Trim();
        var cacheKey = $"cricket-live:search:{normalizedQuery.ToLowerInvariant()}";

        return await _cache.GetOrCreateAsync(
                   cacheKey,
                   async entry =>
                   {
                       entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(Math.Max(30, _options.SearchCacheSeconds));

                       var teams = new List<CricketTeamSearchResultDto>();
                       var players = new List<CricketPlayerSearchResultDto>();

                       try
                       {
                           using var teamsPayload = await _apiClient.SearchTeamsRawAsync(normalizedQuery, cancellationToken);
                           teams = MapTeamsFromSearchPayload(teamsPayload.RootElement, normalizedQuery);
                       }
                       catch (Exception ex)
                       {
                           _logger.LogWarning(ex, "Team search API fallback triggered for query {Query}", normalizedQuery);
                       }

                       try
                       {
                           using var playersPayload = await _apiClient.SearchPlayersRawAsync(normalizedQuery, cancellationToken);
                           players = MapPlayersFromSearchPayload(playersPayload.RootElement, normalizedQuery);
                       }
                       catch (Exception ex)
                       {
                           _logger.LogWarning(ex, "Player search API fallback triggered for query {Query}", normalizedQuery);
                       }

                       if (teams.Count == 0 || players.Count == 0)
                       {
                           var fallback = await BuildFallbackSearchAsync(normalizedQuery, cancellationToken);
                           if (teams.Count == 0)
                           {
                               teams = fallback.Teams;
                           }

                           if (players.Count == 0)
                           {
                               players = fallback.Players;
                           }
                       }

                       return new CricketSearchResponseDto
                       {
                           Query = normalizedQuery,
                           Teams = teams.Take(_options.MaxItems).ToList(),
                           Players = players.Take(_options.MaxItems).ToList()
                       };
                   })
               ?? new CricketSearchResponseDto { Query = normalizedQuery };
    }

    private List<CricketMatchDto> MapMatches(JsonElement root, bool includeLiveOnly)
    {
        var matches = ResolveMatchArray(root)
            .Select(MapMatch)
            .Where(m => !string.IsNullOrWhiteSpace(m.MatchId))
            .ToList();

        if (includeLiveOnly)
        {
            matches = matches
                .Where(IsLiveMatch)
                .Take(_options.MaxItems)
                .ToList();
        }
        else
        {
            matches = matches
                .Where(IsUpcomingMatch)
                .OrderBy(m => m.DateTimeGmt ?? DateTime.MaxValue)
                .Take(_options.MaxItems)
                .ToList();
        }

        return matches;
    }

    private CricketMatchDto MapMatch(JsonElement match)
    {
        var matchId = ReadString(match, "id") ?? string.Empty;
        var teams = BuildTeamScores(match);

        return new CricketMatchDto
        {
            MatchId = matchId,
            Name = ReadString(match, "name") ?? ReadString(match, "series") ?? "Cricket Match",
            MatchType = ReadString(match, "matchType"),
            Venue = ReadString(match, "venue"),
            DateTimeGmt = ReadDateTime(match, "dateTimeGMT"),
            Status = ReadString(match, "status") ?? "Status unavailable",
            SeriesName = ReadString(match, "series"),
            MatchStarted = ReadBoolean(match, "matchStarted"),
            MatchEnded = ReadBoolean(match, "matchEnded"),
            Teams = teams
        };
    }

    private CricketMatchDetailsDto MapMatchDetails(JsonElement match)
    {
        var details = MapMatch(match);

        var innings = ReadArray(match, "score")
            .Select(item => new CricketInningsDto
            {
                Inning = ReadString(item, "inning") ?? "Innings",
                Runs = ReadInt(item, "r"),
                Wickets = ReadInt(item, "w"),
                Overs = ReadDecimal(item, "o")
            })
            .ToList();

        var info = new CricketMatchDetailsDto
        {
            MatchId = details.MatchId,
            Name = details.Name,
            MatchType = details.MatchType,
            Venue = details.Venue,
            DateTimeGmt = details.DateTimeGmt,
            Status = details.Status,
            SeriesName = details.SeriesName,
            TossWinner = ReadString(match, "tossWinner"),
            TossChoice = ReadString(match, "tossChoice"),
            Result = ReadString(match, "result"),
            MatchStarted = details.MatchStarted,
            MatchEnded = details.MatchEnded,
            Teams = details.Teams,
            Scorecard = innings
        };

        return info;
    }

    private List<CricketTeamScoreDto> BuildTeamScores(JsonElement match)
    {
        var teamInfos = ReadArray(match, "teamInfo")
            .Select(info => new
            {
                Name = ReadString(info, "name") ?? "TBD",
                ShortName = ReadString(info, "shortname") ?? ReadString(info, "name") ?? "TBD",
                Logo = ReadString(info, "img")
            })
            .ToList();

        var fallbackTeamNames = ReadArray(match, "teams")
            .Select(item => item.ValueKind == JsonValueKind.String ? item.GetString() : null)
            .Where(item => !string.IsNullOrWhiteSpace(item))
            .Cast<string>()
            .ToList();

        if (teamInfos.Count == 0)
        {
            teamInfos = fallbackTeamNames
                .Select(name => new
                {
                    Name = name,
                    ShortName = name.Length >= 3 ? name[..3].ToUpperInvariant() : name,
                    Logo = (string?)null
                })
                .ToList();
        }

        var scoreRows = ReadArray(match, "score").ToList();

        var result = new List<CricketTeamScoreDto>();
        foreach (var team in teamInfos)
        {
            var matchingScore = scoreRows.FirstOrDefault(score =>
            {
                var inning = ReadString(score, "inning") ?? string.Empty;
                return inning.Contains(team.Name, StringComparison.OrdinalIgnoreCase)
                    || inning.StartsWith(team.ShortName, StringComparison.OrdinalIgnoreCase);
            });

            var runs = ReadInt(matchingScore, "r");
            var wickets = ReadInt(matchingScore, "w");
            var overs = ReadString(matchingScore, "o");

            var scoreText = matchingScore.ValueKind == JsonValueKind.Undefined
                ? "Yet to bat"
                : $"{runs}/{wickets}" + (string.IsNullOrWhiteSpace(overs) ? string.Empty : $" ({overs})");

            result.Add(new CricketTeamScoreDto
            {
                Name = team.Name,
                ShortName = team.ShortName,
                LogoUrl = team.Logo,
                ScoreText = scoreText,
                Inning = ReadString(matchingScore, "inning"),
                Overs = overs
            });
        }

        return result;
    }

    private static bool IsLiveMatch(CricketMatchDto match)
    {
        if (match.MatchEnded)
        {
            return false;
        }

        if (match.MatchStarted)
        {
            return true;
        }

        var status = match.Status;
        return status.Contains("live", StringComparison.OrdinalIgnoreCase)
            || status.Contains("inning", StringComparison.OrdinalIgnoreCase)
            || status.Contains("break", StringComparison.OrdinalIgnoreCase)
            || status.Contains("stumps", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsUpcomingMatch(CricketMatchDto match)
    {
        if (match.MatchEnded)
        {
            return false;
        }

        if (!match.MatchStarted)
        {
            return true;
        }

        return match.Status.Contains("upcoming", StringComparison.OrdinalIgnoreCase)
            || match.Status.Contains("scheduled", StringComparison.OrdinalIgnoreCase)
            || match.Status.Contains("starts", StringComparison.OrdinalIgnoreCase);
    }

    private async Task<CricketSearchResponseDto> BuildFallbackSearchAsync(string query, CancellationToken cancellationToken)
    {
        var normalized = query.ToLowerInvariant();
        var liveMatches = await GetLiveMatchesAsync(cancellationToken);
        var upcomingMatches = await GetUpcomingMatchesAsync(cancellationToken);

        var combined = liveMatches.Concat(upcomingMatches).ToList();

        var teams = combined
            .SelectMany(m => m.Teams)
            .GroupBy(t => t.Name, StringComparer.OrdinalIgnoreCase)
            .Select(group => group.First())
            .Where(team => team.Name.Contains(normalized, StringComparison.OrdinalIgnoreCase)
                || team.ShortName.Contains(normalized, StringComparison.OrdinalIgnoreCase))
            .Select(team => new CricketTeamSearchResultDto
            {
                TeamId = team.Name,
                Name = team.Name,
                ShortName = team.ShortName,
                LogoUrl = team.LogoUrl
            })
            .Take(_options.MaxItems)
            .ToList();

        return new CricketSearchResponseDto
        {
            Query = query,
            Teams = teams,
            Players = []
        };
    }

    private List<CricketTeamSearchResultDto> MapTeamsFromSearchPayload(JsonElement root, string query)
    {
        return ResolveMatchArray(root)
            .Select(item => new CricketTeamSearchResultDto
            {
                TeamId = ReadString(item, "id") ?? ReadString(item, "name") ?? string.Empty,
                Name = ReadString(item, "name") ?? "Unknown Team",
                ShortName = ReadString(item, "shortname") ?? ReadString(item, "name") ?? "TBD",
                LogoUrl = ReadString(item, "img")
            })
            .Where(item => item.Name.Contains(query, StringComparison.OrdinalIgnoreCase)
                || item.ShortName.Contains(query, StringComparison.OrdinalIgnoreCase))
            .DistinctBy(item => item.TeamId)
            .ToList();
    }

    private List<CricketPlayerSearchResultDto> MapPlayersFromSearchPayload(JsonElement root, string query)
    {
        return ResolveMatchArray(root)
            .Select(item => new CricketPlayerSearchResultDto
            {
                PlayerId = ReadString(item, "id") ?? ReadString(item, "name") ?? string.Empty,
                Name = ReadString(item, "name") ?? "Unknown Player",
                TeamName = ReadString(item, "teamName") ?? ReadString(item, "country"),
                Role = ReadString(item, "role") ?? ReadString(item, "battingStyle"),
                ImageUrl = ReadString(item, "playerImg")
            })
            .Where(item => item.Name.Contains(query, StringComparison.OrdinalIgnoreCase)
                || (!string.IsNullOrWhiteSpace(item.TeamName)
                    && item.TeamName.Contains(query, StringComparison.OrdinalIgnoreCase)))
            .DistinctBy(item => item.PlayerId)
            .ToList();
    }

    private static JsonElement? ResolveSingleMatch(JsonElement root)
    {
        if (root.TryGetProperty("data", out var data))
        {
            if (data.ValueKind == JsonValueKind.Object)
            {
                return data;
            }

            if (data.ValueKind == JsonValueKind.Array)
            {
                var first = data.EnumerateArray().FirstOrDefault();
                return first.ValueKind == JsonValueKind.Undefined ? null : first;
            }
        }

        return null;
    }

    private static IEnumerable<JsonElement> ResolveMatchArray(JsonElement root)
    {
        if (root.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Array)
        {
            return data.EnumerateArray();
        }

        if (root.TryGetProperty("matches", out var matches) && matches.ValueKind == JsonValueKind.Array)
        {
            return matches.EnumerateArray();
        }

        return [];
    }

    private static IEnumerable<JsonElement> ReadArray(JsonElement element, string propertyName)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return [];
        }

        if (!element.TryGetProperty(propertyName, out var value) || value.ValueKind != JsonValueKind.Array)
        {
            return [];
        }

        return value.EnumerateArray();
    }

    private static string? ReadString(JsonElement element, string propertyName)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        return element.TryGetProperty(propertyName, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;
    }

    private static int ReadInt(JsonElement element, string propertyName)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return 0;
        }

        if (!element.TryGetProperty(propertyName, out var value))
        {
            return 0;
        }

        return value.ValueKind switch
        {
            JsonValueKind.Number when value.TryGetInt32(out var result) => result,
            JsonValueKind.String when int.TryParse(value.GetString(), out var stringResult) => stringResult,
            _ => 0
        };
    }

    private static decimal ReadDecimal(JsonElement element, string propertyName)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return 0;
        }

        if (!element.TryGetProperty(propertyName, out var value))
        {
            return 0;
        }

        return value.ValueKind switch
        {
            JsonValueKind.Number when value.TryGetDecimal(out var result) => result,
            JsonValueKind.String when decimal.TryParse(value.GetString(), out var stringResult) => stringResult,
            _ => 0
        };
    }

    private static bool ReadBoolean(JsonElement element, string propertyName)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return false;
        }

        if (!element.TryGetProperty(propertyName, out var value))
        {
            return false;
        }

        return value.ValueKind switch
        {
            JsonValueKind.True => true,
            JsonValueKind.False => false,
            JsonValueKind.String when bool.TryParse(value.GetString(), out var parsed) => parsed,
            _ => false
        };
    }

    private static DateTime? ReadDateTime(JsonElement element, string propertyName)
    {
        var raw = ReadString(element, propertyName);
        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        return DateTime.TryParse(raw, out var parsed) ? parsed : null;
    }
}
