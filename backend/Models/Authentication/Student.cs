namespace UniVerse.Api.Models.Authentication;

public class Student : BaseUser
{
    public string StudentId { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public int CurrentSemester { get; set; } = 1;
    public DateTime EnrollmentDate { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "active"; // active, graduated, suspended

    // Navigation — Club memberships (many-to-many)
    public ICollection<Club.StudentClub> StudentClubs { get; set; } = new List<Club.StudentClub>();
}
