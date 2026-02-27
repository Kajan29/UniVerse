using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Admin;

public class AdminCreateUserDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    public string LastName { get; set; } = string.Empty;

    /// <summary>
    /// User type: NormalStudent or ClubMember
    /// </summary>
    public string Role { get; set; } = "NormalStudent";

    /// <summary>
    /// Initial club memberships (optional)
    /// </summary>
    public List<ClubMembershipDto>? ClubMemberships { get; set; }

    public string? Department { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
}

/// <summary>
/// DTO for club membership
/// </summary>
public class ClubMembershipDto
{
    public int? Id { get; set; }
    
    [Required]
    public string ClubType { get; set; } = string.Empty; // MediaClub, SportsClub, EventManagement
    
    [Required]
    public string Position { get; set; } = "Member"; // Member, Treasurer, Secretary, VicePresident, President
    
    public bool IsActive { get; set; } = true;
    public DateTime? JoinedAt { get; set; }
}

/// <summary>
/// DTO for adding/updating a single club membership
/// </summary>
public class AddClubMembershipDto
{
    [Required]
    public string ClubType { get; set; } = string.Empty;
    
    [Required]
    public string Position { get; set; } = "Member";
}

/// <summary>
/// DTO for updating club membership position
/// </summary>
public class UpdateClubMembershipDto
{
    [Required]
    public string Position { get; set; } = string.Empty;
}

public class UserListDto
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string UserType { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public List<ClubMembershipDto> ClubMemberships { get; set; } = new();
    public string? Department { get; set; }
    public string? StudentId { get; set; }
    public string? PhoneNumber { get; set; }
    public bool IsActive { get; set; }
    public bool AccountLocked { get; set; }
    public int FailedLoginAttempts { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class DashboardStatsDto
{
    public int TotalUsers { get; set; }
    public int TotalAdmins { get; set; }
    public int NormalStudentCount { get; set; }
    public int MediaClubCount { get; set; }
    public int SportsClubCount { get; set; }
    public int EventManagementCount { get; set; }
    public LoginStats Logins { get; set; } = new();
    public DateTime LastUpdated { get; set; }
}

public class LoginStats
{
    public int TotalLogins { get; set; }
    public int SuccessfulLogins { get; set; }
    public int FailedLogins { get; set; }
    public int UniqueUsers { get; set; }
}

public class UpdateUserStatusDto
{
    [Required]
    public bool IsActive { get; set; }
    public string? Reason { get; set; }
}

public class UpdateUserRoleDto
{
    [Required]
    public string Role { get; set; } = string.Empty; // NormalStudent or ClubMember
}

public class ResetUserPasswordDto
{
    [Required]
    [MinLength(8)]
    public string NewPassword { get; set; } = string.Empty;
    
    public bool SendEmail { get; set; } = true;
}

public class AdminListDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? Department { get; set; }
    public bool IsActive { get; set; }
    public bool AccountLocked { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateAdminDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(2)]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    [MinLength(2)]
    public string LastName { get; set; } = string.Empty;

    public string? Department { get; set; }

    public string Role { get; set; } = "admin"; // admin or superadmin

    [MinLength(8)]
    public string? Password { get; set; } // Optional - auto-generate if not provided

    public bool SendEmail { get; set; } = true;
}

// Bulk Import DTOs
public class BulkUserImportDto
{
    [Required]
    public IFormFile ExcelFile { get; set; } = null!;
}

public class StudentImportDto
{
    public string StudentId { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string? Department { get; set; }
    public string? Role { get; set; }
}

public class BulkImportResultDto
{
    public int TotalRecords { get; set; }
    public int SuccessCount { get; set; }
    public int FailedCount { get; set; }
    public List<string> Errors { get; set; } = new();
    public List<ImportedUserDto> ImportedUsers { get; set; } = new();
}

public class ImportedUserDto
{
    public string StudentId { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string GeneratedPassword { get; set; } = string.Empty;
    public bool EmailSent { get; set; }
}

// Admin Password Change DTOs
public class AdminPasswordVerifyOTPDto
{
    [Required]
    [StringLength(6, MinimumLength = 6)]
    public string OtpCode { get; set; } = string.Empty;
}

public class AdminPasswordChangeDto
{
    [Required]
    [StringLength(6, MinimumLength = 6)]
    public string OtpCode { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string NewPassword { get; set; } = string.Empty;

    [Required]
    [Compare("NewPassword")]
    public string ConfirmPassword { get; set; } = string.Empty;
}
