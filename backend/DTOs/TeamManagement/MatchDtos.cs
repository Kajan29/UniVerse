namespace UniVerse.Api.DTOs.TeamManagement;

public class CreateMatchDto
{
    public int ActorUserId { get; set; }
    public int TeamId { get; set; }
    public string MatchTitle { get; set; } = string.Empty;
    public string Purpose { get; set; } = string.Empty;
    public string Opponent { get; set; } = string.Empty;
    public DateTime MatchDate { get; set; }
    public string? Notes { get; set; }
}

public class MatchResponseDto
{
    public int Id { get; set; }
    public int TeamId { get; set; }
    public string SportType { get; set; } = string.Empty;
    public string MatchTitle { get; set; } = string.Empty;
    public string Purpose { get; set; } = string.Empty;
    public string Opponent { get; set; } = string.Empty;
    public DateTime MatchDate { get; set; }
    public string? Notes { get; set; }
    public string Status { get; set; } = string.Empty;
    public int? BookingId { get; set; }
    public int CreatedByUserId { get; set; }
}

public class FacilityOptionDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
}
