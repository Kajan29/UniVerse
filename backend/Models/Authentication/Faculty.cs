// TODO: Implement Faculty model
namespace UniVerse.Api.Models.Authentication;

public class Faculty : BaseUser
{
    public string FacultyId { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Qualification { get; set; }
    public string? Specialization { get; set; }
    public DateTime JoiningDate { get; set; } = DateTime.UtcNow;
    public string Designation { get; set; } = "Lecturer"; // Lecturer, Assistant Professor, Professor
}
