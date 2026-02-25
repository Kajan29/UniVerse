// TODO: Implement FacultyDto
namespace UniVerse.Api.DTOs.Faculty;

public class FacultyDto
{
    public int Id { get; set; }
    public string FacultyId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string? DepartmentName { get; set; }
    public string Designation { get; set; } = string.Empty;
    public string? Specialization { get; set; }
}

public class CreateFacultyDto
{
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Qualification { get; set; }
    public string? Specialization { get; set; }
    public string Designation { get; set; } = "Lecturer";
}

public class UpdateFacultyDto
{
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Qualification { get; set; }
    public string? Specialization { get; set; }
    public string? Designation { get; set; }
}
