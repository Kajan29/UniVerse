namespace UniVerse.Api.Models.Club;

/// <summary>
/// Many-to-many join table between Student and Club with position tracking.
/// </summary>
public class StudentClub
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int ClubId { get; set; }

    /// <summary>
    /// member | president | vice_president | secretary
    /// </summary>
    public string Position { get; set; } = "member";

    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public Authentication.Student Student { get; set; } = null!;
    public Club Club { get; set; } = null!;
}
