// TODO: Implement StudentDto
namespace UniVerse.Api.DTOs.Student;

public class StudentDto
{
    public int Id { get; set; }
    public string StudentId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string? DepartmentName { get; set; }
    public string? PhoneNumber { get; set; }
    public int CurrentSemester { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class CreateStudentDto
{
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
}

public class UpdateStudentDto
{
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public int? CurrentSemester { get; set; }
}
