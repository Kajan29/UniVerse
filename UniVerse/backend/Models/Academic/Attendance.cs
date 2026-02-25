// TODO: Implement Attendance model
namespace UniVerse.Api.Models.Academic;

public class Attendance
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int CourseId { get; set; }
    public DateTime Date { get; set; }
    public string Status { get; set; } = "present"; // present, absent, late, excused
    public string? Remarks { get; set; }
    public int MarkedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
