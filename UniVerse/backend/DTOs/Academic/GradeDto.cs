// TODO: Implement GradeDto
namespace UniVerse.Api.DTOs.Academic;

public class GradeDto
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public string? StudentName { get; set; }
    public int CourseId { get; set; }
    public string? CourseName { get; set; }
    public string AssessmentType { get; set; } = string.Empty;
    public decimal MarksObtained { get; set; }
    public decimal MaxMarks { get; set; }
    public string? GradeLetter { get; set; }
    public decimal? GradePoint { get; set; }
}

public class CreateGradeDto
{
    public int StudentId { get; set; }
    public int CourseId { get; set; }
    public int SemesterId { get; set; }
    public string AssessmentType { get; set; } = string.Empty;
    public decimal MarksObtained { get; set; }
    public decimal MaxMarks { get; set; }
}

public class UpdateGradeDto
{
    public decimal? MarksObtained { get; set; }
    public decimal? MaxMarks { get; set; }
}

public class GPADto
{
    public int StudentId { get; set; }
    public string? StudentName { get; set; }
    public decimal SemesterGPA { get; set; }
    public decimal CumulativeGPA { get; set; }
    public int TotalCredits { get; set; }
}
