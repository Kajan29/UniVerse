using System.Collections.Generic;

namespace UniVerse.Api.Models.SportsCity;

public class Team
{
    public int Id { get; set; }
    public string Name { get; set; } = null!;
    public int SportId { get; set; }
    public Sport? Sport { get; set; }
    public ICollection<Player>? Players { get; set; }

    // New fields
    public bool IsApproved { get; set; } = false;
    public DateTime? ApprovedAt { get; set; }

    public int TotalPoints => Players?.Sum(p => p.Points) ?? 0; // Sum of player points
}
