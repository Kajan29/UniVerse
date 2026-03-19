using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public class StudyRoomLayout
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Width { get; set; }
    public int Height { get; set; }
    public string Shape { get; set; } = "rectangle";
    public string Color { get; set; } = "#6366f1";
    public string EntranceSide { get; set; } = "bottom";
    public string LayoutJson { get; set; } = "[]";
    public int TableCount { get; set; }
    public int ChairCount { get; set; }
    public int PlugTableCount { get; set; }
    public int AvailableFromMinutes { get; set; } = 540;
    public int AvailableToMinutes { get; set; } = 1020;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int? CreatedByAdminId { get; set; }
    public Admin? CreatedByAdmin { get; set; }
}