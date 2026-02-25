// TODO: Implement EnrollmentDto
namespace UniVerse.Api.DTOs.Academic;

public class EnrollmentDto
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public string? StudentName { get; set; }
    public int CourseId { get; set; }
    public string? CourseName { get; set; }
    public string? CourseCode { get; set; }
    public int SemesterId { get; set; }
    public DateTime EnrollmentDate { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class CreateEnrollmentDto
{
    public int StudentId { get; set; }
    public int CourseId { get; set; }
    public int SemesterId { get; set; }
}

public class BulkEnrollmentDto
{
    public List<int> StudentIds { get; set; } = new();
    public int CourseId { get; set; }
    public int SemesterId { get; set; }
}
