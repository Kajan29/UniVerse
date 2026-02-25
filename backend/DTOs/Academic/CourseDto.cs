// TODO: Implement CourseDto
namespace UniVerse.Api.DTOs.Academic;

public class CourseDto
{
    public int Id { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int Credits { get; set; }
    public int DepartmentId { get; set; }
    public string? DepartmentName { get; set; }
    public int? FacultyId { get; set; }
    public string? FacultyName { get; set; }
    public int MaxStudents { get; set; }
    public int EnrolledCount { get; set; }
}

public class CreateCourseDto
{
    public string CourseCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int Credits { get; set; }
    public int DepartmentId { get; set; }
    public int? FacultyId { get; set; }
    public int SemesterId { get; set; }
    public int MaxStudents { get; set; } = 50;
}

public class UpdateCourseDto
{
    public string? Name { get; set; }
    public string? Description { get; set; }
    public int? Credits { get; set; }
    public int? FacultyId { get; set; }
    public int? MaxStudents { get; set; }
}
