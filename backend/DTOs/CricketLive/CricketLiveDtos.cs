namespace UniVerse.Api.DTOs.CricketLive;

public class CricketTeamScoreDto
{
    public string Name { get; set; } = "TBD";
    public string ShortName { get; set; } = "TBD";
    public string? LogoUrl { get; set; }
    public string ScoreText { get; set; } = "Yet to bat";
    public string? Inning { get; set; }
    public string? Overs { get; set; }
}

public class CricketInningsDto
{
    public string Inning { get; set; } = "Innings";
    public int Runs { get; set; }
    public int Wickets { get; set; }
    public decimal Overs { get; set; }
}

public class CricketBattingScoreDto
{
    public string TeamName { get; set; } = string.Empty;
    public string BatterName { get; set; } = string.Empty;
    public string Dismissal { get; set; } = "not out";
    public int Runs { get; set; }
    public int Balls { get; set; }
    public int Fours { get; set; }
    public int Sixes { get; set; }
    public decimal StrikeRate { get; set; }
}

public class CricketBowlingFigureDto
{
    public string TeamName { get; set; } = string.Empty;
    public string BowlerName { get; set; } = string.Empty;
    public decimal Overs { get; set; }
    public int Maidens { get; set; }
    public int RunsConceded { get; set; }
    public int Wickets { get; set; }
    public decimal Economy { get; set; }
}

public class CricketMatchDto
{
    public string MatchId { get; set; } = string.Empty;
    public string Name { get; set; } = "Unnamed Match";
    public string? MatchType { get; set; }
    public string? Venue { get; set; }
    public DateTime? DateTimeGmt { get; set; }
    public string Status { get; set; } = "Status unavailable";
    public string? SeriesName { get; set; }
    public bool MatchStarted { get; set; }
    public bool MatchEnded { get; set; }
    public string? CurrentBattingTeam { get; set; }
    public string? CurrentBowlingTeam { get; set; }
    public string? InningsPhase { get; set; }
    public List<CricketTeamScoreDto> Teams { get; set; } = [];
    public List<CricketMatchSourceDto> Sources { get; set; } = [];
}

public class CricketMatchDetailsDto
{
    public string MatchId { get; set; } = string.Empty;
    public string Name { get; set; } = "Unnamed Match";
    public string? MatchType { get; set; }
    public string? Venue { get; set; }
    public DateTime? DateTimeGmt { get; set; }
    public string Status { get; set; } = "Status unavailable";
    public string? SeriesName { get; set; }
    public string? TossWinner { get; set; }
    public string? TossChoice { get; set; }
    public string? Result { get; set; }
    public string? PlayerOfTheMatch { get; set; }
    public string? PlayerOfTheMatchTeam { get; set; }
    public string? PlayerOfTheMatchSummary { get; set; }
    public bool MatchStarted { get; set; }
    public bool MatchEnded { get; set; }
    public string? CurrentBattingTeam { get; set; }
    public string? CurrentBowlingTeam { get; set; }
    public string? InningsPhase { get; set; }
    public List<CricketTeamScoreDto> Teams { get; set; } = [];
    public List<CricketMatchSourceDto> Sources { get; set; } = [];
    public List<CricketInningsDto> Scorecard { get; set; } = [];
    public List<CricketBattingScoreDto> BattingScorecard { get; set; } = [];
    public List<CricketBowlingFigureDto> BowlingFigures { get; set; } = [];
}

public class CricketTeamSearchResultDto
{
    public string TeamId { get; set; } = string.Empty;
    public string Name { get; set; } = "Unknown Team";
    public string ShortName { get; set; } = "TBD";
    public string? LogoUrl { get; set; }
}

public class CricketPlayerSearchResultDto
{
    public string PlayerId { get; set; } = string.Empty;
    public string Name { get; set; } = "Unknown Player";
    public string? TeamName { get; set; }
    public string? Role { get; set; }
    public string? ImageUrl { get; set; }
}

public class CricketSearchResponseDto
{
    public string Query { get; set; } = string.Empty;
    public List<CricketTeamSearchResultDto> Teams { get; set; } = [];
    public List<CricketPlayerSearchResultDto> Players { get; set; } = [];
}

public class CricketMatchSourceDto
{
    public string Type { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
}

public class CricketSourceOptionDto
{
    public string Type { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int MatchCount { get; set; }
}

public class CricketDashboardResponseDto
{
    public string? SelectedSourceType { get; set; }
    public string? SelectedSourceId { get; set; }
    public List<CricketSourceOptionDto> AvailableSources { get; set; } = [];
    public List<CricketMatchDto> LiveMatches { get; set; } = [];
    public List<CricketMatchDto> UpcomingMatches { get; set; } = [];
}
