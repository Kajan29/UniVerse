// TODO: Implement DepartmentDto
namespace UniVerse.Api.DTOs.Academic;

public class DepartmentDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int? HeadOfDepartmentId { get; set; }
    public string? HeadOfDepartmentName { get; set; }
    public int StudentCount { get; set; }
    public int FacultyCount { get; set; }
    public int CourseCount { get; set; }
}

public class CreateDepartmentDto
{
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int? HeadOfDepartmentId { get; set; }
}

public class UpdateDepartmentDto
{
    public string? Name { get; set; }
    public string? Description { get; set; }
    public int? HeadOfDepartmentId { get; set; }
}
