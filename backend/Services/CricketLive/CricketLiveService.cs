using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.CricketLive;

namespace UniVerse.Api.Services.CricketLive;

public class CricketLiveService : ICricketLiveService
{
    private readonly ICricketApiClient _apiClient;
    private readonly AppDbContext _dbContext;
    private readonly IMemoryCache _cache;
    private readonly CricketApiOptions _options;
    private readonly ILogger<CricketLiveService> _logger;

    public CricketLiveService(
        ICricketApiClient apiClient,
        AppDbContext dbContext,
        IMemoryCache cache,
        IOptions<CricketApiOptions> options,
        ILogger<CricketLiveService> logger)
    {
        _apiClient = apiClient;
        _dbContext = dbContext;
        _cache = cache;
        _logger = logger;
        _options = options.Value;
    }

    public async Task<IReadOnlyList<CricketMatchDto>> GetLiveMatchesAsync(
        string? sourceType = null,
        string? sourceId = null,
        CancellationToken cancellationToken = default)
    {
        var matches = await GetCachedLiveMatchesAsync(cancellationToken);
        return ApplySourceFilter(matches, sourceType, sourceId);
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
                var universeKeywords = await GetUniVerseCricketKeywordsAsync(cancellationToken);
                try
                {
                    using var payload = await _apiClient.GetMatchDetailsRawAsync(matchId, cancellationToken);

                    var matchElement = ResolveSingleMatch(payload.RootElement);
                    if (!matchElement.HasValue)
                    {
                        return null;
                    }

                    var details = MapMatchDetails(matchElement.Value);
                    return IsUniVerseMatch(details, universeKeywords) ? details : null;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Falling back to sample UniVerse cricket match details for {MatchId}.", matchId);
                    var sampleMatch = (await BuildSampleLiveMatchesAsync(cancellationToken))
                        .Concat(await BuildSampleUpcomingMatchesAsync(cancellationToken))
                        .FirstOrDefault(match => string.Equals(match.MatchId, matchId, StringComparison.OrdinalIgnoreCase));

                    if (sampleMatch == null)
                    {
                        return null;
                    }

                    var sampleDetails = new CricketMatchDetailsDto
                        {
                            MatchId = sampleMatch.MatchId,
                            Name = sampleMatch.Name,
                            MatchType = sampleMatch.MatchType,
                            Venue = sampleMatch.Venue,
                            DateTimeGmt = sampleMatch.DateTimeGmt,
                            Status = sampleMatch.Status,
                            SeriesName = sampleMatch.SeriesName,
                            MatchStarted = sampleMatch.MatchStarted,
                            MatchEnded = sampleMatch.MatchEnded,
                            CurrentBattingTeam = sampleMatch.CurrentBattingTeam,
                            CurrentBowlingTeam = sampleMatch.CurrentBowlingTeam,
                            InningsPhase = sampleMatch.InningsPhase,
                            Teams = sampleMatch.Teams,
                            Sources = sampleMatch.Sources,
                            TossWinner = sampleMatch.Teams.FirstOrDefault()?.Name,
                            TossChoice = "Bat",
                            Result = sampleMatch.MatchEnded ? sampleMatch.Status : null,
                            Scorecard = BuildSampleScorecard(sampleMatch),
                            BattingScorecard = await BuildSampleBattingScorecardAsync(sampleMatch, cancellationToken),
                            BowlingFigures = await BuildSampleBowlingFiguresAsync(sampleMatch, cancellationToken)
                        };

                    ApplyInningsState(sampleDetails);
                    ApplyPlayerOfTheMatch(sampleDetails);
                    return sampleDetails;
                }
            });
    }

    public async Task<IReadOnlyList<CricketMatchDto>> GetUpcomingMatchesAsync(
        string? sourceType = null,
        string? sourceId = null,
        CancellationToken cancellationToken = default)
    {
        var matches = await GetCachedUpcomingMatchesAsync(cancellationToken);
        return ApplySourceFilter(matches, sourceType, sourceId);
    }

    public async Task<CricketDashboardResponseDto> GetDashboardAsync(
        string? sourceType = null,
        string? sourceId = null,
        CancellationToken cancellationToken = default)
    {
        var liveMatches = await GetCachedLiveMatchesAsync(cancellationToken);
        var upcomingMatches = await GetCachedUpcomingMatchesAsync(cancellationToken);
        var combinedMatches = liveMatches.Concat(upcomingMatches).ToList();

        var normalizedSourceType = NormalizeSourceType(sourceType);
        var normalizedSourceId = NormalizeSourceId(sourceId);

        return new CricketDashboardResponseDto
        {
            SelectedSourceType = normalizedSourceType,
            SelectedSourceId = normalizedSourceId,
            AvailableSources = BuildSourceOptions(combinedMatches),
            LiveMatches = ApplySourceFilter(liveMatches, normalizedSourceType, normalizedSourceId).ToList(),
            UpcomingMatches = ApplySourceFilter(upcomingMatches, normalizedSourceType, normalizedSourceId).ToList()
        };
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

    private async Task<List<CricketMatchDto>> GetCachedLiveMatchesAsync(CancellationToken cancellationToken)
    {
        var universeKeywords = await GetUniVerseCricketKeywordsAsync(cancellationToken);

        return await _cache.GetOrCreateAsync(
                   "cricket-live:matches",
                   async entry =>
                   {
                       entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(Math.Max(10, _options.LiveCacheSeconds));
                       try
                       {
                           using var payload = await _apiClient.GetLiveMatchesRawAsync(cancellationToken);
                           return MapMatches(payload.RootElement, includeLiveOnly: true)
                               .Where(match => IsUniVerseMatch(match, universeKeywords))
                               .ToList();
                       }
                       catch (Exception ex)
                       {
                           _logger.LogWarning(ex, "Falling back to sample UniVerse live cricket data.");
                           return await BuildSampleLiveMatchesAsync(cancellationToken);
                       }
                   })
               ?? [];
    }

    private async Task<List<CricketMatchDto>> GetCachedUpcomingMatchesAsync(CancellationToken cancellationToken)
    {
        var universeKeywords = await GetUniVerseCricketKeywordsAsync(cancellationToken);

        return await _cache.GetOrCreateAsync(
                   "cricket-live:upcoming",
                   async entry =>
                   {
                       entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(Math.Max(30, _options.UpcomingCacheSeconds));
                       try
                       {
                           using var payload = await _apiClient.GetUpcomingMatchesRawAsync(cancellationToken);
                           return MapMatches(payload.RootElement, includeLiveOnly: false)
                               .Where(match => IsUniVerseMatch(match, universeKeywords))
                               .ToList();
                       }
                       catch (Exception ex)
                       {
                           _logger.LogWarning(ex, "Falling back to sample UniVerse upcoming cricket data.");
                           return await BuildSampleUpcomingMatchesAsync(cancellationToken);
                       }
                   })
               ?? [];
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

        var dto = new CricketMatchDto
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
            Teams = teams,
            Sources = BuildSources(match)
        };

        ApplyInningsState(dto);
        return dto;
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
            PlayerOfTheMatch = ReadString(match, "playerOfMatch") ?? ReadString(match, "playerOfTheMatch"),
            MatchStarted = details.MatchStarted,
            MatchEnded = details.MatchEnded,
            CurrentBattingTeam = details.CurrentBattingTeam,
            CurrentBowlingTeam = details.CurrentBowlingTeam,
            InningsPhase = details.InningsPhase,
            Teams = details.Teams,
            Scorecard = innings,
            BattingScorecard = [],
            BowlingFigures = [],
            Sources = details.Sources
        };

        ApplyInningsState(info);
        ApplyPlayerOfTheMatch(info);
        return info;
    }

    private List<CricketMatchSourceDto> BuildSources(JsonElement match)
    {
        var sources = new List<CricketMatchSourceDto>();

        AddSource(
            sources,
            "series",
            ReadStringAny(match, "series_id", "seriesId", "seriesIdStr"),
            ReadStringAny(match, "series", "seriesName"));

        AddSource(
            sources,
            "category",
            ReadStringAny(match, "matchType", "type", "category"),
            ReadStringAny(match, "matchType", "type", "category"));

        AddSource(
            sources,
            "organization",
            ReadStringAny(match, "organizationId", "organisationId", "competitionId", "leagueId"),
            ReadStringAny(match, "organization", "organisation", "competition", "league"));

        return sources
            .GroupBy(source => $"{source.Type}:{source.Id}", StringComparer.OrdinalIgnoreCase)
            .Select(group => group.First())
            .ToList();
    }

    private static void AddSource(List<CricketMatchSourceDto> sources, string type, string? rawId, string? rawName)
    {
        var name = rawName?.Trim();
        var id = rawId?.Trim();

        if (string.IsNullOrWhiteSpace(id))
        {
            id = name;
        }

        var normalizedId = NormalizeSourceId(id);
        if (string.IsNullOrWhiteSpace(normalizedId) || string.IsNullOrWhiteSpace(name))
        {
            return;
        }

        sources.Add(new CricketMatchSourceDto
        {
            Type = NormalizeSourceType(type) ?? type,
            Id = normalizedId,
            Name = name
        });
    }

    private static IReadOnlyList<CricketMatchDto> ApplySourceFilter(
        IReadOnlyList<CricketMatchDto> matches,
        string? sourceType,
        string? sourceId)
    {
        var normalizedSourceType = NormalizeSourceType(sourceType);
        var normalizedSourceId = NormalizeSourceId(sourceId);

        if (string.IsNullOrWhiteSpace(normalizedSourceType) || string.IsNullOrWhiteSpace(normalizedSourceId))
        {
            return matches.ToList();
        }

        return matches
            .Where(match => match.Sources.Any(source =>
                string.Equals(NormalizeSourceType(source.Type), normalizedSourceType, StringComparison.OrdinalIgnoreCase)
                && string.Equals(NormalizeSourceId(source.Id), normalizedSourceId, StringComparison.OrdinalIgnoreCase)))
            .ToList();
    }

    private static List<CricketSourceOptionDto> BuildSourceOptions(IEnumerable<CricketMatchDto> matches)
    {
        return matches
            .SelectMany(match => match.Sources)
            .GroupBy(source => new
            {
                Type = NormalizeSourceType(source.Type) ?? string.Empty,
                Id = NormalizeSourceId(source.Id) ?? string.Empty
            })
            .Where(group => !string.IsNullOrWhiteSpace(group.Key.Type) && !string.IsNullOrWhiteSpace(group.Key.Id))
            .Select(group =>
            {
                var first = group.First();
                return new CricketSourceOptionDto
                {
                    Type = group.Key.Type,
                    Id = group.Key.Id,
                    Name = first.Name,
                    MatchCount = group.Count()
                };
            })
            .OrderBy(option => GetSourceTypeSortOrder(option.Type))
            .ThenBy(option => option.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static int GetSourceTypeSortOrder(string type)
    {
        return NormalizeSourceType(type) switch
        {
            "series" => 0,
            "organization" => 1,
            "category" => 2,
            _ => 99
        };
    }

    private async Task<List<CricketMatchDto>> BuildSampleLiveMatchesAsync(CancellationToken cancellationToken)
    {
        var teams = await GetUniVerseCricketTeamNamesAsync(cancellationToken);
        var homeTeam = teams.FirstOrDefault() ?? "UniVerse Cricket Team";
        var secondTeam = teams.Skip(1).FirstOrDefault() ?? "Engineering Faculty XI";

        return
        [
            CreateSampleMatch(
                matchId: "sample-live-1",
                name: $"{homeTeam} vs {secondTeam}",
                seriesName: "UniVerse Inter Faculty T20",
                venue: "UniVerse Cricket Ground",
                status: $"{homeTeam} need 24 runs in 18 balls",
                matchStarted: true,
                matchEnded: false,
                dateTimeGmt: DateTime.UtcNow.AddMinutes(-75),
                teamAName: homeTeam,
                teamAShortName: BuildShortName(homeTeam),
                teamAScore: "142/5 (17.0)",
                teamBName: secondTeam,
                teamBShortName: BuildShortName(secondTeam),
                teamBScore: "165/7 (20.0)",
                sourceName: "UniVerse Inter Faculty T20"),
            CreateSampleMatch(
                matchId: "sample-live-2",
                name: $"{homeTeam} vs Royal Campus CC",
                seriesName: "UniVerse Invitational Cup",
                venue: "UniVerse Sports Complex",
                status: "Innings break",
                matchStarted: true,
                matchEnded: false,
                dateTimeGmt: DateTime.UtcNow.AddMinutes(-120),
                teamAName: homeTeam,
                teamAShortName: BuildShortName(homeTeam),
                teamAScore: "178/6 (20.0)",
                teamBName: "Royal Campus CC",
                teamBShortName: "RCC",
                teamBScore: "Yet to bat",
                sourceName: "UniVerse Invitational Cup")
        ];
    }

    private async Task<List<CricketMatchDto>> BuildSampleUpcomingMatchesAsync(CancellationToken cancellationToken)
    {
        var teams = await GetUniVerseCricketTeamNamesAsync(cancellationToken);
        var homeTeam = teams.FirstOrDefault() ?? "UniVerse Cricket Team";
        var secondTeam = teams.Skip(1).FirstOrDefault() ?? "Science Faculty XI";

        return
        [
            CreateSampleMatch(
                matchId: "sample-upcoming-1",
                name: $"{homeTeam} vs {secondTeam}",
                seriesName: "UniVerse Inter Faculty T20",
                venue: "UniVerse Cricket Ground",
                status: "Match starts at 3:00 PM",
                matchStarted: false,
                matchEnded: false,
                dateTimeGmt: DateTime.UtcNow.AddHours(5),
                teamAName: homeTeam,
                teamAShortName: BuildShortName(homeTeam),
                teamAScore: "Yet to bat",
                teamBName: secondTeam,
                teamBShortName: BuildShortName(secondTeam),
                teamBScore: "Yet to bat",
                sourceName: "UniVerse Inter Faculty T20"),
            CreateSampleMatch(
                matchId: "sample-upcoming-2",
                name: $"{homeTeam} vs City College CC",
                seriesName: "UniVerse Champions Trophy",
                venue: "UniVerse Main Oval",
                status: "Scheduled",
                matchStarted: false,
                matchEnded: false,
                dateTimeGmt: DateTime.UtcNow.AddDays(1),
                teamAName: homeTeam,
                teamAShortName: BuildShortName(homeTeam),
                teamAScore: "Yet to bat",
                teamBName: "City College CC",
                teamBShortName: "CCC",
                teamBScore: "Yet to bat",
                sourceName: "UniVerse Champions Trophy")
        ];
    }

    private async Task<List<string>> GetUniVerseCricketTeamNamesAsync(CancellationToken cancellationToken)
    {
        try
        {
            var sportsHubTeams = await _dbContext.Teams
                .AsNoTracking()
                .Where(team => team.Sport != null && team.Sport.Name == "Cricket")
                .Select(team => team.Name)
                .ToListAsync(cancellationToken);

            var teamManagementTeams = await _dbContext.TeamManagementTeams
                .AsNoTracking()
                .Where(team => team.SportType == "Cricket")
                .Select(team => team.Name)
                .ToListAsync(cancellationToken);

            var names = sportsHubTeams
                .Concat(teamManagementTeams)
                .Where(name => !string.IsNullOrWhiteSpace(name))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            return names.Count > 0 ? names : ["UniVerse Cricket Team"];
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Unable to load UniVerse cricket teams from the database. Using built-in sample team names.");
            return ["UniVerse Cricket Team"];
        }
    }

    private static CricketMatchDto CreateSampleMatch(
        string matchId,
        string name,
        string seriesName,
        string venue,
        string status,
        bool matchStarted,
        bool matchEnded,
        DateTime dateTimeGmt,
        string teamAName,
        string teamAShortName,
        string teamAScore,
        string teamBName,
        string teamBShortName,
        string teamBScore,
        string sourceName)
    {
        var match = new CricketMatchDto
        {
            MatchId = matchId,
            Name = name,
            MatchType = "t20",
            Venue = venue,
            DateTimeGmt = dateTimeGmt,
            Status = status,
            SeriesName = seriesName,
            MatchStarted = matchStarted,
            MatchEnded = matchEnded,
            Teams =
            [
                new CricketTeamScoreDto
                {
                    Name = teamAName,
                    ShortName = teamAShortName,
                    ScoreText = teamAScore
                },
                new CricketTeamScoreDto
                {
                    Name = teamBName,
                    ShortName = teamBShortName,
                    ScoreText = teamBScore
                }
            ],
            Sources =
            [
                new CricketMatchSourceDto
                {
                    Type = "series",
                    Id = NormalizeSourceId(sourceName) ?? sourceName.ToLowerInvariant(),
                    Name = sourceName
                },
                new CricketMatchSourceDto
                {
                    Type = "organization",
                    Id = "universe",
                    Name = "UniVerse"
                },
                new CricketMatchSourceDto
                {
                    Type = "category",
                    Id = "cricket",
                    Name = "Cricket"
                }
            ]
        };

        ApplyInningsState(match);
        return match;
    }

    private static void ApplyInningsState(CricketMatchDto match)
    {
        var state = ResolveInningsState(match.Teams, match.Status, match.MatchStarted, match.MatchEnded);
        match.CurrentBattingTeam = state.BattingTeam;
        match.CurrentBowlingTeam = state.BowlingTeam;
        match.InningsPhase = state.Phase;
    }

    private static void ApplyInningsState(CricketMatchDetailsDto match)
    {
        var state = ResolveInningsState(match.Teams, match.Status, match.MatchStarted, match.MatchEnded);
        match.CurrentBattingTeam = state.BattingTeam;
        match.CurrentBowlingTeam = state.BowlingTeam;
        match.InningsPhase = state.Phase;
    }

    private static void ApplyPlayerOfTheMatch(CricketMatchDetailsDto match)
    {
        if (!string.IsNullOrWhiteSpace(match.PlayerOfTheMatch))
        {
            return;
        }

        var topBatter = match.BattingScorecard
            .OrderByDescending(row => row.Runs)
            .ThenByDescending(row => row.StrikeRate)
            .FirstOrDefault();

        var topBowler = match.BowlingFigures
            .OrderByDescending(row => row.Wickets)
            .ThenBy(row => row.Economy)
            .FirstOrDefault();

        if (topBatter == null && topBowler == null)
        {
            return;
        }

        if (topBatter != null && (topBowler == null || topBatter.Runs >= topBowler.Wickets * 20))
        {
            match.PlayerOfTheMatch = topBatter.BatterName;
            match.PlayerOfTheMatchTeam = topBatter.TeamName;
            match.PlayerOfTheMatchSummary = $"{topBatter.Runs} runs from {topBatter.Balls} balls";
            return;
        }

        match.PlayerOfTheMatch = topBowler!.BowlerName;
        match.PlayerOfTheMatchTeam = topBowler.TeamName;
        match.PlayerOfTheMatchSummary = $"{topBowler.Wickets} wickets for {topBowler.RunsConceded} runs";
    }

    private static (string? BattingTeam, string? BowlingTeam, string Phase) ResolveInningsState(
        IReadOnlyList<CricketTeamScoreDto> teams,
        string status,
        bool matchStarted,
        bool matchEnded)
    {
        if (matchEnded)
        {
            return (null, null, "Completed");
        }

        if (!matchStarted)
        {
            return (null, null, "Scheduled");
        }

        var scoredTeams = teams
            .Where(team => HasScore(team.ScoreText))
            .ToList();
        var yetToBatTeams = teams
            .Where(team => !HasScore(team.ScoreText))
            .ToList();

        var statusBattingTeam = FindTeamMentionedInStatus(teams, status);
        if (statusBattingTeam != null)
        {
            return (
                statusBattingTeam.Name,
                teams.FirstOrDefault(team => !SameTeam(team, statusBattingTeam))?.Name,
                "Live");
        }

        if (status.Contains("innings break", StringComparison.OrdinalIgnoreCase)
            || status.Contains("inning break", StringComparison.OrdinalIgnoreCase))
        {
            var nextBatting = yetToBatTeams.FirstOrDefault();
            var nextBowling = scoredTeams.LastOrDefault() ?? teams.FirstOrDefault(team => !SameTeam(team, nextBatting));

            return (
                nextBatting?.Name,
                nextBowling?.Name,
                "Innings break");
        }

        if (scoredTeams.Count == 1 && yetToBatTeams.Count > 0)
        {
            return (scoredTeams[0].Name, teams.FirstOrDefault(team => !SameTeam(team, scoredTeams[0]))?.Name, "First innings");
        }

        if (scoredTeams.Count >= 2)
        {
            var battingTeam = scoredTeams.Last();
            return (battingTeam.Name, teams.FirstOrDefault(team => !SameTeam(team, battingTeam))?.Name, "Second innings");
        }

        return (null, null, "Live");
    }

    private static CricketTeamScoreDto? FindTeamMentionedInStatus(IReadOnlyList<CricketTeamScoreDto> teams, string status)
    {
        if (string.IsNullOrWhiteSpace(status))
        {
            return null;
        }

        return teams.FirstOrDefault(team =>
            (!string.IsNullOrWhiteSpace(team.Name)
                && status.Contains(team.Name, StringComparison.OrdinalIgnoreCase))
            || (!string.IsNullOrWhiteSpace(team.ShortName)
                && status.Contains(team.ShortName, StringComparison.OrdinalIgnoreCase)));
    }

    private static bool HasScore(string? scoreText)
    {
        return !string.IsNullOrWhiteSpace(scoreText)
            && !scoreText.Contains("yet to bat", StringComparison.OrdinalIgnoreCase);
    }

    private static bool SameTeam(CricketTeamScoreDto? left, CricketTeamScoreDto? right)
    {
        if (left == null || right == null)
        {
            return false;
        }

        return string.Equals(left.Name, right.Name, StringComparison.OrdinalIgnoreCase);
    }

    private static List<CricketInningsDto> BuildSampleScorecard(CricketMatchDto match)
    {
        var scorecard = new List<CricketInningsDto>();

        foreach (var team in match.Teams)
        {
            var parsed = ParseScoreText(team.ScoreText);
            if (parsed == null)
            {
                continue;
            }

            scorecard.Add(new CricketInningsDto
            {
                Inning = $"{team.Name} Innings",
                Runs = parsed.Value.Runs,
                Wickets = parsed.Value.Wickets,
                Overs = parsed.Value.Overs
            });
        }

        return scorecard;
    }

    private async Task<List<CricketBattingScoreDto>> BuildSampleBattingScorecardAsync(
        CricketMatchDto match,
        CancellationToken cancellationToken)
    {
        var result = new List<CricketBattingScoreDto>();
        var playerNames = await GetCricketPlayerNamesByTeamAsync(match, cancellationToken);

        foreach (var team in match.Teams)
        {
            var parsed = ParseScoreText(team.ScoreText);
            if (parsed == null)
            {
                continue;
            }

            var runs = parsed.Value.Runs;
            var wickets = parsed.Value.Wickets;

            result.AddRange(
            [
                CreateBattingRow(team.Name, GetPlayerName(playerNames, team.Name, 0, "Opening Batter"), "c midwicket b pace", Math.Max(18, runs / 3), 32, 5, 1),
                CreateBattingRow(team.Name, GetPlayerName(playerNames, team.Name, 1, "Top Order Batter"), wickets > 1 ? "b spin" : "not out", Math.Max(12, runs / 4), 24, 3, 1),
                CreateBattingRow(team.Name, GetPlayerName(playerNames, team.Name, 2, "Captain"), "not out", Math.Max(24, runs / 5), 18, 4, 2),
                CreateBattingRow(team.Name, GetPlayerName(playerNames, team.Name, 3, "Finisher"), wickets > 4 ? "run out" : "not out", Math.Max(8, runs / 8), 10, 1, 1)
            ]);
        }

        return result;
    }

    private async Task<List<CricketBowlingFigureDto>> BuildSampleBowlingFiguresAsync(
        CricketMatchDto match,
        CancellationToken cancellationToken)
    {
        var result = new List<CricketBowlingFigureDto>();
        var playerNames = await GetCricketPlayerNamesByTeamAsync(match, cancellationToken);

        foreach (var battingTeam in match.Teams)
        {
            var bowlingTeam = match.Teams.FirstOrDefault(team => !SameTeam(team, battingTeam));
            var parsed = ParseScoreText(battingTeam.ScoreText);
            if (parsed == null || bowlingTeam == null)
            {
                continue;
            }

            var runs = parsed.Value.Runs;
            var wickets = parsed.Value.Wickets;

            result.AddRange(
            [
                CreateBowlingRow(bowlingTeam.Name, GetPlayerName(playerNames, bowlingTeam.Name, 1, "Strike Bowler"), 4.0m, 0, Math.Max(18, runs / 5), Math.Min(3, wickets)),
                CreateBowlingRow(bowlingTeam.Name, GetPlayerName(playerNames, bowlingTeam.Name, 2, "Spinner"), 4.0m, 0, Math.Max(20, runs / 4), wickets >= 4 ? 2 : 1),
                CreateBowlingRow(bowlingTeam.Name, GetPlayerName(playerNames, bowlingTeam.Name, 3, "All-rounder"), 3.0m, 0, Math.Max(14, runs / 6), wickets >= 6 ? 1 : 0)
            ]);
        }

        return result;
    }

    private async Task<Dictionary<string, List<string>>> GetCricketPlayerNamesByTeamAsync(
        CricketMatchDto match,
        CancellationToken cancellationToken)
    {
        var requestedTeamNames = match.Teams
            .Select(team => team.Name)
            .Where(name => !string.IsNullOrWhiteSpace(name))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var result = requestedTeamNames.ToDictionary(
            name => name,
            _ => new List<string>(),
            StringComparer.OrdinalIgnoreCase);

        if (requestedTeamNames.Count == 0)
        {
            return result;
        }

        try
        {
            var sportsHubPlayers = await _dbContext.Players
                .AsNoTracking()
                .Where(player => player.Team != null
                    && player.Team.Sport != null
                    && player.Team.Sport.Name == "Cricket"
                    && requestedTeamNames.Contains(player.Team.Name))
                .OrderByDescending(player => player.Role == "Captain")
                .ThenBy(player => player.Id)
                .Select(player => new
                {
                    TeamName = player.Team!.Name,
                    PlayerName = player.FullName
                })
                .ToListAsync(cancellationToken);

            foreach (var player in sportsHubPlayers)
            {
                if (!string.IsNullOrWhiteSpace(player.PlayerName))
                {
                    result[player.TeamName].Add(player.PlayerName.Trim());
                }
            }

            var teamManagementPlayers = await (
                    from team in _dbContext.TeamManagementTeams.AsNoTracking()
                    join membership in _dbContext.TeamManagementMemberships.AsNoTracking()
                        on team.Id equals membership.TeamId
                    join user in _dbContext.Users.AsNoTracking()
                        on membership.UserId equals user.Id
                    where team.SportType == "Cricket"
                        && requestedTeamNames.Contains(team.Name)
                        && membership.IsActive
                        && membership.Role != "Coach"
                    orderby membership.Role == "Captain" descending, membership.Id
                    select new
                    {
                        TeamName = team.Name,
                        PlayerName = (user.FirstName + " " + user.LastName).Trim()
                    })
                .ToListAsync(cancellationToken);

            foreach (var player in teamManagementPlayers)
            {
                if (!string.IsNullOrWhiteSpace(player.PlayerName)
                    && !result[player.TeamName].Contains(player.PlayerName, StringComparer.OrdinalIgnoreCase))
                {
                    result[player.TeamName].Add(player.PlayerName.Trim());
                }
            }

            var cricketStudentNames = await (
                    from team in _dbContext.TeamManagementTeams.AsNoTracking()
                    join membership in _dbContext.TeamManagementMemberships.AsNoTracking()
                        on team.Id equals membership.TeamId
                    join user in _dbContext.Users.AsNoTracking()
                        on membership.UserId equals user.Id
                    where team.SportType == "Cricket"
                        && membership.IsActive
                        && membership.Role != "Coach"
                    orderby membership.Role == "Captain" descending, membership.Id
                    select (user.FirstName + " " + user.LastName).Trim())
                .ToListAsync(cancellationToken);

            foreach (var teamName in requestedTeamNames)
            {
                result[teamName] = PreferPlayerNames(cricketStudentNames, result[teamName]);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Unable to load cricket player names from database. Using descriptive fallback names.");
        }

        foreach (var teamName in requestedTeamNames)
        {
            AppendMissingPlayerNames(result[teamName], GetFallbackCricketStudentNames());
        }

        return result;
    }

    private static List<string> PreferPlayerNames(IEnumerable<string> preferred, IEnumerable<string> existing)
    {
        return preferred
            .Concat(existing)
            .Where(name => !string.IsNullOrWhiteSpace(name))
            .Select(name => name.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(6)
            .ToList();
    }

    private static void AppendMissingPlayerNames(List<string> target, IEnumerable<string> source)
    {
        foreach (var name in source)
        {
            if (target.Count >= 6)
            {
                return;
            }

            if (!string.IsNullOrWhiteSpace(name)
                && !target.Contains(name.Trim(), StringComparer.OrdinalIgnoreCase))
            {
                target.Add(name.Trim());
            }
        }
    }

    private static string GetPlayerName(
        IReadOnlyDictionary<string, List<string>> playersByTeam,
        string teamName,
        int index,
        string roleName)
    {
        if (playersByTeam.TryGetValue(teamName, out var names) && names.Count > index)
        {
            return names[index];
        }

        var fallbackNames = GetFallbackCricketStudentNames();
        if (fallbackNames.Count > index)
        {
            return fallbackNames[index];
        }

        return roleName;
    }

    private static List<string> GetFallbackCricketStudentNames()
    {
        return
        [
            "Captain Cricket",
            "Member1 Cricket",
            "Member2 Cricket",
            "Member3 Cricket",
            "Cricket Star A1",
            "Cricket Pro A2"
        ];
    }

    private static CricketBattingScoreDto CreateBattingRow(
        string teamName,
        string batterName,
        string dismissal,
        int runs,
        int balls,
        int fours,
        int sixes)
    {
        return new CricketBattingScoreDto
        {
            TeamName = teamName,
            BatterName = batterName,
            Dismissal = dismissal,
            Runs = runs,
            Balls = balls,
            Fours = fours,
            Sixes = sixes,
            StrikeRate = balls == 0 ? 0 : Math.Round((decimal)runs / balls * 100, 2)
        };
    }

    private static CricketBowlingFigureDto CreateBowlingRow(
        string teamName,
        string bowlerName,
        decimal overs,
        int maidens,
        int runsConceded,
        int wickets)
    {
        return new CricketBowlingFigureDto
        {
            TeamName = teamName,
            BowlerName = bowlerName,
            Overs = overs,
            Maidens = maidens,
            RunsConceded = runsConceded,
            Wickets = wickets,
            Economy = overs == 0 ? 0 : Math.Round(runsConceded / overs, 2)
        };
    }

    private static (int Runs, int Wickets, decimal Overs)? ParseScoreText(string? scoreText)
    {
        if (string.IsNullOrWhiteSpace(scoreText) || scoreText.Contains("yet to bat", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var scorePart = scoreText;
        var overs = 0m;

        var oversStart = scoreText.IndexOf('(');
        var oversEnd = scoreText.IndexOf(')');
        if (oversStart >= 0 && oversEnd > oversStart)
        {
            scorePart = scoreText[..oversStart].Trim();
            decimal.TryParse(scoreText[(oversStart + 1)..oversEnd], out overs);
        }

        var scoreTokens = scorePart.Split('/', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (scoreTokens.Length != 2)
        {
            return null;
        }

        return int.TryParse(scoreTokens[0], out var runs) && int.TryParse(scoreTokens[1], out var wickets)
            ? (runs, wickets, overs)
            : null;
    }

    private static string BuildShortName(string teamName)
    {
        var parts = teamName.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (parts.Length == 0)
        {
            return "UNI";
        }

        if (parts.Length == 1)
        {
            return parts[0].Length <= 3 ? parts[0].ToUpperInvariant() : parts[0][..3].ToUpperInvariant();
        }

        return string.Concat(parts.Take(3).Select(part => char.ToUpperInvariant(part[0])));
    }

    private async Task<HashSet<string>> GetUniVerseCricketKeywordsAsync(CancellationToken cancellationToken)
    {
        return await _cache.GetOrCreateAsync(
                   "cricket-live:universe-keywords",
                   async entry =>
                   {
                       entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10);

                       var keywords = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
                       {
                           "universe",
                           "uni verse",
                           "universe university",
                           "universe cricket",
                           "universe cricket team"
                       };

                       foreach (var name in await GetUniVerseCricketTeamNamesAsync(cancellationToken))
                       {
                           AddKeywordVariants(keywords, name);
                       }

                       return keywords;
                   })
               ?? new HashSet<string>(StringComparer.OrdinalIgnoreCase);
    }

    private static void AddKeywordVariants(HashSet<string> keywords, string? rawValue)
    {
        if (string.IsNullOrWhiteSpace(rawValue))
        {
            return;
        }

        var normalized = NormalizeTeamName(rawValue);
        if (string.IsNullOrWhiteSpace(normalized))
        {
            return;
        }

        keywords.Add(normalized);

        if (normalized.EndsWith(" team", StringComparison.OrdinalIgnoreCase))
        {
            keywords.Add(normalized[..^5].Trim());
        }

        if (normalized.StartsWith("cricket ", StringComparison.OrdinalIgnoreCase))
        {
            keywords.Add(normalized["cricket ".Length..].Trim());
        }
    }

    private static bool IsUniVerseMatch(CricketMatchDto match, HashSet<string> universeKeywords)
    {
        var searchableValues = new List<string?>
        {
            match.Name,
            match.SeriesName,
            match.Venue
        };

        searchableValues.AddRange(match.Teams.Select(team => team.Name));
        searchableValues.AddRange(match.Teams.Select(team => team.ShortName));

        foreach (var value in searchableValues)
        {
            var normalized = NormalizeTeamName(value);
            if (string.IsNullOrWhiteSpace(normalized))
            {
                continue;
            }

            if (universeKeywords.Contains(normalized))
            {
                return true;
            }

            if (universeKeywords.Any(keyword => normalized.Contains(keyword, StringComparison.OrdinalIgnoreCase)))
            {
                return true;
            }
        }

        return false;
    }

    private static bool IsUniVerseMatch(CricketMatchDetailsDto match, HashSet<string> universeKeywords)
    {
        var summary = new CricketMatchDto
        {
            MatchId = match.MatchId,
            Name = match.Name,
            MatchType = match.MatchType,
            Venue = match.Venue,
            DateTimeGmt = match.DateTimeGmt,
            Status = match.Status,
            SeriesName = match.SeriesName,
            MatchStarted = match.MatchStarted,
            MatchEnded = match.MatchEnded,
            CurrentBattingTeam = match.CurrentBattingTeam,
            CurrentBowlingTeam = match.CurrentBowlingTeam,
            InningsPhase = match.InningsPhase,
            Teams = match.Teams,
            Sources = match.Sources
        };

        return IsUniVerseMatch(summary, universeKeywords);
    }

    private static string NormalizeTeamName(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        var chars = value
            .Trim()
            .ToLowerInvariant()
            .Select(ch => char.IsLetterOrDigit(ch) || char.IsWhiteSpace(ch) ? ch : ' ')
            .ToArray();

        return string.Join(' ', new string(chars)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries));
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
        var liveMatches = await GetLiveMatchesAsync(cancellationToken: cancellationToken);
        var upcomingMatches = await GetUpcomingMatchesAsync(cancellationToken: cancellationToken);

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

    private static string? ReadStringAny(JsonElement element, params string[] propertyNames)
    {
        foreach (var propertyName in propertyNames)
        {
            var value = ReadString(element, propertyName);
            if (!string.IsNullOrWhiteSpace(value))
            {
                return value;
            }
        }

        return null;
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

    private static string? NormalizeSourceType(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim().ToLowerInvariant();
    }

    private static string? NormalizeSourceId(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim().ToLowerInvariant();
    }
}
