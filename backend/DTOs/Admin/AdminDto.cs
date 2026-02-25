using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Admin;

public class AdminCreateStudentDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    public string LastName { get; set; } = string.Empty;

    [Required]
    public int DepartmentId { get; set; }

    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
}

public class BulkImportResultDto
{
    public int TotalRows { get; set; }
    public int SuccessCount { get; set; }
    public int FailedCount { get; set; }
    public List<BulkImportErrorDto> Errors { get; set; } = new();
}

public class BulkImportErrorDto
{
    public int Row { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
}

public class BulkImportPreviewDto
{
    public int TotalRows { get; set; }
    public int ValidRows { get; set; }
    public int InvalidRows { get; set; }
    public List<BulkImportPreviewRowDto> Rows { get; set; } = new();
}

public class BulkImportPreviewRowDto
{
    public int Row { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public bool IsValid { get; set; }
    public string? Error { get; set; }
    public bool IsDuplicate { get; set; }
}

public class UserListDto
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string UserType { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public bool MustChangePassword { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public List<string> ClubMemberships { get; set; } = new();
}

public class DashboardStatsDto
{
    public int TotalStudents { get; set; }
    public int TotalFaculty { get; set; }
    public int TotalAdmins { get; set; }
    public int TotalClubs { get; set; }
    public int ActiveStudents { get; set; }
    public List<ClubStatDto> ClubStats { get; set; } = new();
}

public class ClubStatDto
{
    public string ClubName { get; set; } = string.Empty;
    public int MemberCount { get; set; }
}
