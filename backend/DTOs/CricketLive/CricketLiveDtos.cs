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
    public List<CricketTeamScoreDto> Teams { get; set; } = [];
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
    public bool MatchStarted { get; set; }
    public bool MatchEnded { get; set; }
    public List<CricketTeamScoreDto> Teams { get; set; } = [];
    public List<CricketInningsDto> Scorecard { get; set; } = [];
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
