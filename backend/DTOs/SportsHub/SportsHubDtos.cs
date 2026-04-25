namespace UniVerse.Api.DTOs.SportsHub;

public class SportCardDto
{
    public int Id { get; set; }
    public string Name { get; set; } = null!;
    public string Icon { get; set; } = null!;
    public int TotalMatchesPlayed { get; set; }
}

public class MatchListItemDto
{
    public int Id { get; set; }
    public string TeamAName { get; set; } = null!;
    public string TeamBName { get; set; } = null!;
    public string TeamACaptain { get; set; } = "TBD";
    public string TeamBCaptain { get; set; } = "TBD";
    public string TeamAScore { get; set; } = null!;
    public string TeamBScore { get; set; } = null!;
    public DateTime MatchDate { get; set; }
    public string? Venue { get; set; }
    public string? Winner { get; set; }
    public string DurationLabel { get; set; } = "Not recorded";
    public bool HasDetails { get; set; } = true;
    public List<MatchParticipantDto> Participants { get; set; } = [];
}

public class MatchParticipantDto
{
    public int PlayerId { get; set; }
    public string PlayerName { get; set; } = null!;
    public int TeamId { get; set; }
    public string TeamName { get; set; } = null!;
    public string Role { get; set; } = null!;
}

public class TeamSummaryDto
{
    public int TeamId { get; set; }
    public string TeamName { get; set; } = null!;
    public string CaptainName { get; set; } = "TBD";
    public int MemberCount { get; set; }
    public int MatchesPlayed { get; set; }
    public int Wins { get; set; }
    public int Losses { get; set; }
    public List<TeamMemberPreviewDto> Members { get; set; } = [];
}

public class TeamMemberPreviewDto
{
    public int PlayerId { get; set; }
    public string PlayerName { get; set; } = null!;
    public string Role { get; set; } = null!;
}

public class TopPerformerDto
{
    public string StatType { get; set; } = null!;
    public int PlayerId { get; set; }
    public string PlayerName { get; set; } = null!;
    public decimal Value { get; set; }
}

public class SportDetailsDto
{
    public int SportId { get; set; }
    public string SportName { get; set; } = null!;
    public string Icon { get; set; } = null!;
    public int TotalMatchesPlayed { get; set; }
    public int TotalTeams { get; set; }
    public int TotalStudents { get; set; }
    public List<MatchListItemDto> Matches { get; set; } = [];
    public List<TeamSummaryDto> Teams { get; set; } = [];
    public List<TopPerformerDto> TopPerformers { get; set; } = [];
}

public class StatEntryDto
{
    public string StatType { get; set; } = null!;
    public decimal Value { get; set; }
}

public class PlayerPerformanceDto
{
    public int PlayerId { get; set; }
    public string PlayerName { get; set; } = null!;
    public int TeamId { get; set; }
    public string TeamName { get; set; } = null!;
    public string Role { get; set; } = null!;
    public List<StatEntryDto> Stats { get; set; } = [];
}

public class MatchDetailsDto
{
    public int MatchId { get; set; }
    public int SportId { get; set; }
    public string SportName { get; set; } = null!;
    public string TeamAName { get; set; } = null!;
    public string TeamBName { get; set; } = null!;
    public string TeamACaptain { get; set; } = "TBD";
    public string TeamBCaptain { get; set; } = "TBD";
    public string TeamAScore { get; set; } = null!;
    public string TeamBScore { get; set; } = null!;
    public DateTime MatchDate { get; set; }
    public string? Venue { get; set; }
    public string? Winner { get; set; }
    public string DurationLabel { get; set; } = "Not recorded";
    public List<PlayerPerformanceDto> PlayerPerformances { get; set; } = [];
}

public class TeamMatchHistoryDto
{
    public int MatchId { get; set; }
    public string Opponent { get; set; } = null!;
    public string TeamScore { get; set; } = null!;
    public string OpponentScore { get; set; } = null!;
    public DateTime MatchDate { get; set; }
    public string? Venue { get; set; }
    public string Result { get; set; } = "Draw";
    public bool HasDetails { get; set; } = true;
}

public class TeamPlayerDto
{
    public int PlayerId { get; set; }
    public string PlayerName { get; set; } = null!;
    public string Role { get; set; } = null!;
    public int MatchesPlayed { get; set; }
    public DateTime? LastPlayedAt { get; set; }
    public List<StatEntryDto> AggregatedStats { get; set; } = [];
}

public class TeamDetailsDto
{
    public int TeamId { get; set; }
    public int SportId { get; set; }
    public string SportName { get; set; } = null!;
    public string TeamName { get; set; } = null!;
    public string CaptainName { get; set; } = "TBD";
    public int MatchesPlayed { get; set; }
    public int Wins { get; set; }
    public int Losses { get; set; }
    public int TotalMembers { get; set; }
    public List<TeamPlayerDto> Members { get; set; } = [];
    public List<TeamMatchHistoryDto> MatchHistory { get; set; } = [];
}

public class PlayerMatchPerformanceDto
{
    public int MatchId { get; set; }
    public DateTime MatchDate { get; set; }
    public string MatchLabel { get; set; } = null!;
    public string Opponent { get; set; } = null!;
    public List<StatEntryDto> Stats { get; set; } = [];
}

public class PlayerPerformanceSummaryDto
{
    public int PlayerId { get; set; }
    public string PlayerName { get; set; } = null!;
    public int TeamId { get; set; }
    public string TeamName { get; set; } = null!;
    public int SportId { get; set; }
    public string SportName { get; set; } = null!;
    public string Role { get; set; } = null!;
    public List<StatEntryDto> AggregatedStats { get; set; } = [];
    public List<PlayerMatchPerformanceDto> MatchWisePerformance { get; set; } = [];
}

public class CreateSportRequest
{
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
}

public class CreateTeamRequest
{
    public string Name { get; set; } = null!;
    public int SportId { get; set; }
}

public class CreatePlayerRequest
{
    public string FullName { get; set; } = null!;
    public string Role { get; set; } = null!;
    public int TeamId { get; set; }
}

public class CreateMatchRequest
{
    public int SportId { get; set; }
    public int TeamAId { get; set; }
    public int TeamBId { get; set; }
    public string TeamAScore { get; set; } = null!;
    public string TeamBScore { get; set; } = null!;
    public DateTime MatchDate { get; set; }
    public int? WinnerTeamId { get; set; }
    public string? Venue { get; set; }
}

public class UpsertPlayerStatRequest
{
    public int MatchId { get; set; }
    public int PlayerId { get; set; }
    public string StatType { get; set; } = null!;
    public decimal Value { get; set; }
}
