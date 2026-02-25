using System.Text.RegularExpressions;
using ClosedXML.Excel;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Repositories.Club;
using UniVerse.Api.Services.Auth;
using UniVerse.Api.Services.Email;

namespace UniVerse.Api.Services.Admin;

public class UserManagementService : IUserManagementService
{
    private readonly StudentRepository _studentRepo;
    private readonly AdminRepository _adminRepo;
    private readonly FacultyRepository _facultyRepo;
    private readonly ClubRepository _clubRepo;
    private readonly ActivityLogRepository _activityLogRepo;
    private readonly IEmailService _emailService;
    private readonly ILogger<UserManagementService> _logger;

    public UserManagementService(
        StudentRepository studentRepo,
        AdminRepository adminRepo,
        FacultyRepository facultyRepo,
        ClubRepository clubRepo,
        ActivityLogRepository activityLogRepo,
        IEmailService emailService,
        ILogger<UserManagementService> logger)
    {
        _studentRepo = studentRepo;
        _adminRepo = adminRepo;
        _facultyRepo = facultyRepo;
        _clubRepo = clubRepo;
        _activityLogRepo = activityLogRepo;
        _emailService = emailService;
        _logger = logger;
    }

    public async Task<ServiceResult<UserListDto>> CreateStudentAsync(AdminCreateStudentDto dto, int adminId)
    {
        if (await _studentRepo.EmailExistsAsync(dto.Email))
            return ServiceResult<UserListDto>.Fail("A student with this email already exists.");

        var username = await GenerateUniqueUsername(dto.FirstName, dto.LastName);
        var rawPassword = GenerateSecurePassword();
        var studentId = await GenerateStudentId();

        var student = new Student
        {
            Email = dto.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(rawPassword),
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            Username = username,
            StudentId = studentId,
            DepartmentId = dto.DepartmentId,
            PhoneNumber = dto.PhoneNumber,
            Address = dto.Address,
            DateOfBirth = dto.DateOfBirth,
            Gender = dto.Gender,
            ApprovalStatus = "approved",
            MustChangePassword = true,
            EmailVerified = true
        };

        await _studentRepo.CreateAsync(student);

        // Send credentials via email
        await _emailService.SendCredentialsEmailAsync(student.Email, student.FirstName, username, rawPassword, "Student");

        // Log activity
        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "UserCreated",
            EntityType = "Student",
            EntityId = student.Id,
            Details = $"Student {student.FirstName} {student.LastName} created by admin"
        });

        return ServiceResult<UserListDto>.Ok(MapStudentToUserList(student));
    }

    public async Task<ServiceResult<BulkImportPreviewDto>> PreviewBulkImportAsync(Stream fileStream, string fileName)
    {
        var rows = await ParseFileAsync(fileStream, fileName);
        var preview = new BulkImportPreviewDto
        {
            TotalRows = rows.Count,
            Rows = new List<BulkImportPreviewRowDto>()
        };

        var emailSet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        for (int i = 0; i < rows.Count; i++)
        {
            var row = rows[i];
            var previewRow = new BulkImportPreviewRowDto
            {
                Row = i + 1,
                Email = row.Email,
                FirstName = row.FirstName,
                LastName = row.LastName,
                DepartmentId = row.DepartmentId,
                IsValid = true
            };

            // Validate
            if (string.IsNullOrWhiteSpace(row.Email) || !IsValidEmail(row.Email))
            {
                previewRow.IsValid = false;
                previewRow.Error = "Invalid email";
            }
            else if (await _studentRepo.EmailExistsAsync(row.Email))
            {
                previewRow.IsValid = false;
                previewRow.Error = "Email already exists";
                previewRow.IsDuplicate = true;
            }
            else if (!emailSet.Add(row.Email))
            {
                previewRow.IsValid = false;
                previewRow.Error = "Duplicate email in file";
                previewRow.IsDuplicate = true;
            }

            if (string.IsNullOrWhiteSpace(row.FirstName))
            {
                previewRow.IsValid = false;
                previewRow.Error = (previewRow.Error != null ? previewRow.Error + "; " : "") + "First name required";
            }

            preview.Rows.Add(previewRow);
        }

        preview.ValidRows = preview.Rows.Count(r => r.IsValid);
        preview.InvalidRows = preview.Rows.Count(r => !r.IsValid);
        return ServiceResult<BulkImportPreviewDto>.Ok(preview);
    }

    public async Task<ServiceResult<BulkImportResultDto>> BulkImportStudentsAsync(Stream fileStream, string fileName, int adminId)
    {
        var rows = await ParseFileAsync(fileStream, fileName);
        var result = new BulkImportResultDto { TotalRows = rows.Count };

        for (int i = 0; i < rows.Count; i++)
        {
            var row = rows[i];
            try
            {
                if (string.IsNullOrWhiteSpace(row.Email) || !IsValidEmail(row.Email))
                {
                    result.Errors.Add(new BulkImportErrorDto { Row = i + 1, Email = row.Email, Reason = "Invalid email" });
                    result.FailedCount++;
                    continue;
                }

                if (await _studentRepo.EmailExistsAsync(row.Email))
                {
                    result.Errors.Add(new BulkImportErrorDto { Row = i + 1, Email = row.Email, Reason = "Email already exists" });
                    result.FailedCount++;
                    continue;
                }

                var username = await GenerateUniqueUsername(row.FirstName, row.LastName);
                var rawPassword = GenerateSecurePassword();
                var studentId = await GenerateStudentId();

                var student = new Student
                {
                    Email = row.Email,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(rawPassword),
                    FirstName = row.FirstName,
                    LastName = row.LastName,
                    Username = username,
                    StudentId = studentId,
                    DepartmentId = row.DepartmentId,
                    ApprovalStatus = "approved",
                    MustChangePassword = true,
                    EmailVerified = true
                };

                await _studentRepo.CreateAsync(student);

                // Send credentials email (fire-and-forget)
                _ = _emailService.SendCredentialsEmailAsync(student.Email, student.FirstName, username, rawPassword, "Student");

                result.SuccessCount++;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Bulk import error at row {Row}", i + 1);
                result.Errors.Add(new BulkImportErrorDto { Row = i + 1, Email = row.Email, Reason = ex.Message });
                result.FailedCount++;
            }
        }

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "BulkImport",
            EntityType = "Student",
            Details = $"Bulk imported {result.SuccessCount}/{result.TotalRows} students"
        });

        return ServiceResult<BulkImportResultDto>.Ok(result);
    }

    public async Task<ServiceResult<List<UserListDto>>> GetAllUsersAsync()
    {
        var students = await _studentRepo.GetAllAsync();
        var faculties = await _facultyRepo.GetAllAsync();
        var admins = await _adminRepo.GetAllAsync();

        var users = new List<UserListDto>();

        users.AddRange(students.Select(MapStudentToUserList));
        users.AddRange(faculties.Select(f => new UserListDto
        {
            Id = f.Id,
            Email = f.Email,
            FirstName = f.FirstName,
            LastName = f.LastName,
            UserType = "Faculty",
            Username = f.FacultyId,
            IsActive = f.IsActive,
            MustChangePassword = f.MustChangePassword,
            Status = "active",
            CreatedAt = f.CreatedAt
        }));
        users.AddRange(admins.Select(a => new UserListDto
        {
            Id = a.Id,
            Email = a.Email,
            FirstName = a.FirstName,
            LastName = a.LastName,
            UserType = "Admin",
            Username = a.Email,
            IsActive = a.IsActive,
            MustChangePassword = a.MustChangePassword,
            Status = a.Role,
            CreatedAt = a.CreatedAt
        }));

        return ServiceResult<List<UserListDto>>.Ok(users.OrderByDescending(u => u.CreatedAt).ToList());
    }

    public async Task<ServiceResult<UserListDto>> GetUserByIdAsync(int id, string userType)
    {
        switch (userType)
        {
            case "Student":
                var student = await _studentRepo.GetByIdAsync(id);
                if (student == null) return ServiceResult<UserListDto>.Fail("Student not found.");
                return ServiceResult<UserListDto>.Ok(MapStudentToUserList(student));
            case "Faculty":
                var faculty = await _facultyRepo.GetByIdAsync(id);
                if (faculty == null) return ServiceResult<UserListDto>.Fail("Faculty not found.");
                return ServiceResult<UserListDto>.Ok(new UserListDto
                {
                    Id = faculty.Id, Email = faculty.Email, FirstName = faculty.FirstName,
                    LastName = faculty.LastName, UserType = "Faculty", IsActive = faculty.IsActive,
                    CreatedAt = faculty.CreatedAt
                });
            case "Admin":
                var admin = await _adminRepo.GetByIdAsync(id);
                if (admin == null) return ServiceResult<UserListDto>.Fail("Admin not found.");
                return ServiceResult<UserListDto>.Ok(new UserListDto
                {
                    Id = admin.Id, Email = admin.Email, FirstName = admin.FirstName,
                    LastName = admin.LastName, UserType = "Admin", IsActive = admin.IsActive,
                    CreatedAt = admin.CreatedAt
                });
            default:
                return ServiceResult<UserListDto>.Fail("Invalid user type.");
        }
    }

    public async Task<ServiceResult> DeactivateUserAsync(int id, string userType, int adminId)
    {
        BaseUser? user = userType switch
        {
            "Student" => await _studentRepo.GetByIdAsync(id),
            "Faculty" => await _facultyRepo.GetByIdAsync(id),
            "Admin" => await _adminRepo.GetByIdAsync(id),
            _ => null
        };

        if (user == null) return ServiceResult.Fail("User not found.");
        user.IsActive = false;

        switch (userType)
        {
            case "Student": await _studentRepo.UpdateAsync((Student)user); break;
            case "Faculty": await _facultyRepo.UpdateAsync((Faculty)user); break;
            case "Admin": await _adminRepo.UpdateAsync((Models.Authentication.Admin)user); break;
        }

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId, PerformedByUserType = "Admin",
            Action = "UserDeactivated", EntityType = userType, EntityId = id
        });

        return ServiceResult.Ok("User deactivated.");
    }

    public async Task<ServiceResult> ActivateUserAsync(int id, string userType, int adminId)
    {
        BaseUser? user = userType switch
        {
            "Student" => await _studentRepo.GetByIdAsync(id),
            "Faculty" => await _facultyRepo.GetByIdAsync(id),
            "Admin" => await _adminRepo.GetByIdAsync(id),
            _ => null
        };

        if (user == null) return ServiceResult.Fail("User not found.");
        user.IsActive = true;

        switch (userType)
        {
            case "Student": await _studentRepo.UpdateAsync((Student)user); break;
            case "Faculty": await _facultyRepo.UpdateAsync((Faculty)user); break;
            case "Admin": await _adminRepo.UpdateAsync((Models.Authentication.Admin)user); break;
        }

        return ServiceResult.Ok("User activated.");
    }

    public async Task<ServiceResult> DeleteUserAsync(int id, string userType, int adminId)
    {
        switch (userType)
        {
            case "Student": await _studentRepo.DeleteAsync(id); break;
            case "Faculty": await _facultyRepo.DeleteAsync(id); break;
            case "Admin": await _adminRepo.DeleteAsync(id); break;
            default: return ServiceResult.Fail("Invalid user type.");
        }

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId, PerformedByUserType = "Admin",
            Action = "UserDeleted", EntityType = userType, EntityId = id
        });

        return ServiceResult.Ok("User deleted.");
    }

    public async Task<ServiceResult<DashboardStatsDto>> GetDashboardStatsAsync()
    {
        var students = await _studentRepo.GetAllAsync();
        var faculties = await _facultyRepo.GetAllAsync();
        var admins = await _adminRepo.GetAllAsync();
        var clubs = await _clubRepo.GetAllAsync();

        return ServiceResult<DashboardStatsDto>.Ok(new DashboardStatsDto
        {
            TotalStudents = students.Count,
            TotalFaculty = faculties.Count,
            TotalAdmins = admins.Count,
            TotalClubs = clubs.Count,
            ActiveStudents = students.Count(s => s.IsActive),
            ClubStats = clubs.Select(c => new ClubStatDto
            {
                ClubName = c.Name,
                MemberCount = c.StudentClubs?.Count ?? 0
            }).ToList()
        });
    }

    // ---- Private Helpers ----

    private async Task<string> GenerateUniqueUsername(string firstName, string lastName)
    {
        var baseName = Regex.Replace($"{firstName.ToLower().Trim()}{lastName.ToLower().Trim()[..Math.Min(1, lastName.Trim().Length)]}", @"[^a-z]", "");
        var random = new Random();
        string username;
        do
        {
            username = $"{baseName}{random.Next(100, 999)}";
        } while (await _studentRepo.UsernameExistsAsync(username));

        return username;
    }

    private static string GenerateSecurePassword()
    {
        const string upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        const string lower = "abcdefghjkmnpqrstuvwxyz";
        const string digits = "23456789";
        const string special = "!@#$%";
        var random = new Random();

        var password = new char[12];
        password[0] = upper[random.Next(upper.Length)];
        password[1] = lower[random.Next(lower.Length)];
        password[2] = digits[random.Next(digits.Length)];
        password[3] = special[random.Next(special.Length)];

        var allChars = upper + lower + digits + special;
        for (int i = 4; i < 12; i++)
            password[i] = allChars[random.Next(allChars.Length)];

        // Shuffle
        for (int i = password.Length - 1; i > 0; i--)
        {
            int j = random.Next(i + 1);
            (password[i], password[j]) = (password[j], password[i]);
        }

        return new string(password);
    }

    private async Task<string> GenerateStudentId()
    {
        var year = DateTime.UtcNow.Year.ToString();
        var count = await _studentRepo.CountAsync() + 1;
        return $"STU{year}{count:D4}";
    }

    private static bool IsValidEmail(string email)
    {
        try
        {
            var addr = new System.Net.Mail.MailAddress(email);
            return addr.Address == email;
        }
        catch { return false; }
    }

    private async Task<List<BulkImportRow>> ParseFileAsync(Stream fileStream, string fileName)
    {
        var rows = new List<BulkImportRow>();

        if (fileName.EndsWith(".csv", StringComparison.OrdinalIgnoreCase))
        {
            using var reader = new StreamReader(fileStream);
            // Skip header
            await reader.ReadLineAsync();
            string? line;
            while ((line = await reader.ReadLineAsync()) != null)
            {
                var parts = line.Split(',');
                if (parts.Length >= 3)
                {
                    rows.Add(new BulkImportRow
                    {
                        Email = parts[0].Trim().Trim('"'),
                        FirstName = parts[1].Trim().Trim('"'),
                        LastName = parts[2].Trim().Trim('"'),
                        DepartmentId = parts.Length > 3 && int.TryParse(parts[3].Trim(), out var deptId) ? deptId : 1
                    });
                }
            }
        }
        else if (fileName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase) || fileName.EndsWith(".xls", StringComparison.OrdinalIgnoreCase))
        {
            using var workbook = new XLWorkbook(fileStream);
            var worksheet = workbook.Worksheets.First();
            var rowCount = worksheet.LastRowUsed()?.RowNumber() ?? 0;

            for (int i = 2; i <= rowCount; i++) // Skip header row
            {
                var email = worksheet.Cell(i, 1).GetString().Trim();
                var firstName = worksheet.Cell(i, 2).GetString().Trim();
                var lastName = worksheet.Cell(i, 3).GetString().Trim();
                var deptStr = worksheet.Cell(i, 4).GetString().Trim();
                int.TryParse(deptStr, out var deptId);

                if (!string.IsNullOrEmpty(email))
                {
                    rows.Add(new BulkImportRow
                    {
                        Email = email,
                        FirstName = firstName,
                        LastName = lastName,
                        DepartmentId = deptId > 0 ? deptId : 1
                    });
                }
            }
        }

        return rows;
    }

    private static UserListDto MapStudentToUserList(Student s)
    {
        return new UserListDto
        {
            Id = s.Id,
            Email = s.Email,
            FirstName = s.FirstName,
            LastName = s.LastName,
            UserType = "Student",
            Username = s.Username,
            IsActive = s.IsActive,
            MustChangePassword = s.MustChangePassword,
            Status = s.Status,
            CreatedAt = s.CreatedAt,
            ClubMemberships = s.StudentClubs?.Select(sc => $"{sc.Club?.Name}:{sc.Position}").ToList() ?? new()
        };
    }

    private class BulkImportRow
    {
        public string Email { get; set; } = string.Empty;
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
    }
}
