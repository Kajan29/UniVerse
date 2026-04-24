namespace UniVerse.Api.Services.CricketLive;

public class CricketApiOptions
{
    public const string SectionName = "CricketApi";

    public string BaseUrl { get; set; } = "https://api.cricapi.com/v1/";
    public string ApiKey { get; set; } = string.Empty;
    public string ApiKeyQueryName { get; set; } = "apikey";
    public string? ApiKeyHeaderName { get; set; }

    public string LiveMatchesEndpoint { get; set; } = "currentMatches";
    public string MatchDetailsEndpoint { get; set; } = "match_info";
    public string UpcomingMatchesEndpoint { get; set; } = "matches";
    public string TeamsSearchEndpoint { get; set; } = "teams";
    public string PlayersSearchEndpoint { get; set; } = "players";

    public int TimeoutSeconds { get; set; } = 15;
    public int MaxItems { get; set; } = 20;

    public int LiveCacheSeconds { get; set; } = 20;
    public int MatchDetailsCacheSeconds { get; set; } = 30;
    public int UpcomingCacheSeconds { get; set; } = 300;
    public int SearchCacheSeconds { get; set; } = 120;
}
