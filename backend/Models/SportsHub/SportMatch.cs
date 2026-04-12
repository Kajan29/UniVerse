using UniVerse.Api.Models.SportsCity;

namespace UniVerse.Api.Models.SportsHub;

public class SportMatch
{
    public int Id { get; set; }
    public int SportId { get; set; }
    public Sport? Sport { get; set; }

    public int TeamAId { get; set; }
    public Team? TeamA { get; set; }

    public int TeamBId { get; set; }
    public Team? TeamB { get; set; }

    public int? WinnerTeamId { get; set; }
    public Team? WinnerTeam { get; set; }

    public string TeamAScore { get; set; } = "0";
    public string TeamBScore { get; set; } = "0";
    public DateTime MatchDate { get; set; }
    public string? Venue { get; set; }
}
