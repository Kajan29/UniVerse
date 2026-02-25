// TODO: Implement Grade model
namespace UniVerse.Api.Models.Academic;

public class Grade
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int CourseId { get; set; }
    public int SemesterId { get; set; }
    public string AssessmentType { get; set; } = string.Empty; // midterm, final, assignment, quiz
    public decimal MarksObtained { get; set; }
    public decimal MaxMarks { get; set; }
    public string? GradeLetter { get; set; }
    public decimal? GradePoint { get; set; }
    public int GradedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
