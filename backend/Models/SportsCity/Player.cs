namespace UniVerse.Api.Models.SportsCity;

public class Player
{
    public int Id { get; set; }
    public string FullName { get; set; } = null!;
    public string Role { get; set; } = null!; // Captain / Member
    public int TeamId { get; set; }
    public Team? Team { get; set; }

    // New fields
    public int Points { get; set; } = 0;
    public bool IsApproved { get; set; } = false; // Admin approval
    public DateTime? ApprovedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
