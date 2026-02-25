// TODO: Implement Course model
namespace UniVerse.Api.Models.Academic;

public class Course
{
    public int Id { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int Credits { get; set; }
    public int DepartmentId { get; set; }
    public int? FacultyId { get; set; }
    public int SemesterId { get; set; }
    public int MaxStudents { get; set; } = 50;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
