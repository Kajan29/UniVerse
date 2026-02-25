// TODO: Implement AttendanceDto
namespace UniVerse.Api.DTOs.Academic;

public class AttendanceDto
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public string? StudentName { get; set; }
    public int CourseId { get; set; }
    public DateTime Date { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Remarks { get; set; }
}

public class MarkAttendanceDto
{
    public int CourseId { get; set; }
    public DateTime Date { get; set; }
    public List<StudentAttendanceDto> Attendances { get; set; } = new();
}

public class StudentAttendanceDto
{
    public int StudentId { get; set; }
    public string Status { get; set; } = "present";
    public string? Remarks { get; set; }
}

public class AttendanceReportDto
{
    public int StudentId { get; set; }
    public string? StudentName { get; set; }
    public int TotalClasses { get; set; }
    public int PresentCount { get; set; }
    public int AbsentCount { get; set; }
    public decimal AttendancePercentage { get; set; }
}
