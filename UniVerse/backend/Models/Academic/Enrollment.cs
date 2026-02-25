// TODO: Implement Enrollment model
namespace UniVerse.Api.Models.Academic;

public class Enrollment
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int CourseId { get; set; }
    public int SemesterId { get; set; }
    public DateTime EnrollmentDate { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "enrolled"; // enrolled, completed, dropped
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
