using UniVerse.Api.Models.SportsCity;

namespace UniVerse.Api.Models.SportsHub;

public class PlayerStat
{
    public int Id { get; set; }
    public int MatchId { get; set; }
    public SportMatch? Match { get; set; }

    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public string StatType { get; set; } = null!;
    public decimal Value { get; set; }
}
