using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services.Admin;
using UniVerse.Api.Services.Auth;
using UniVerse.Api.Services.Email;
using System.Security.Claims;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "admin,superadmin")]
public class AdminController : ControllerBase
{
    private readonly ILogger<AdminController> _logger;
    private readonly IUserManagementService _userMgmt;
    private readonly IExcelImportService _excelImportService;
    private readonly IEmailService _emailService;
    private readonly IEmailValidationService _emailValidationService;
    private readonly ActivityLogRepository _activityLogRepo;
    private readonly UserRepository _userRepo;
    private readonly AdminRepository _adminRepo;
    private readonly LoginLogRepository _loginLogRepo;
    private readonly AppDbContext _context;

    public AdminController(
        ILogger<AdminController> logger,
        IUserManagementService userMgmt,
        IExcelImportService excelImportService,
        IEmailService emailService,
        IEmailValidationService emailValidationService,
        ActivityLogRepository activityLogRepo,
        UserRepository userRepo,
        AdminRepository adminRepo,
        LoginLogRepository loginLogRepo,
        AppDbContext context)
    {
        _logger = logger;
        _userMgmt = userMgmt;
        _excelImportService = excelImportService;
        _emailService = emailService;
        _emailValidationService = emailValidationService;
        _activityLogRepo = activityLogRepo;
        _userRepo = userRepo;
        _adminRepo = adminRepo;
        _loginLogRepo = loginLogRepo;
        _context = context;
    }

    // ============ DASHBOARD ============

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var totalUsers = await _context.Users.CountAsync();
        var activeUsers = await _context.Users.CountAsync(u => u.IsActive);
        var lockedUsers = await _context.Users.CountAsync(u => u.AccountLocked);

        var totalAdmins = await _context.Admins.CountAsync();
        var superAdminCount = await _context.Admins.CountAsync(a => a.Role == "superadmin");

        var normalStudents = await _context.Users.CountAsync(u => u.Role == UserRoles.NormalStudent);
        var mediaClub = await _context.Users.CountAsync(u => u.Role == UserRoles.MediaClub);
        var sportsClub = await _context.Users.CountAsync(u => u.Role == UserRoles.SportsClub);
        var eventMgmt = await _context.Users.CountAsync(u => u.Role == UserRoles.EventManagement);

        var today = DateTime.UtcNow.Date;
        var loginStats = await _loginLogRepo.GetLoginStatsAsync(today, DateTime.UtcNow);

        return Ok(new DashboardStatsDto
        {
            TotalUsers = totalUsers,
            TotalAdmins = totalAdmins,
            NormalStudentCount = normalStudents,
            MediaClubCount = mediaClub,
            SportsClubCount = sportsClub,
            EventManagementCount = eventMgmt,
            Logins = new LoginStats
            {
                TotalLogins = loginStats.GetValueOrDefault("totalLogins", 0),
                SuccessfulLogins = loginStats.GetValueOrDefault("successfulLogins", 0),
                FailedLogins = loginStats.GetValueOrDefault("failedLogins", 0),
                UniqueUsers = loginStats.GetValueOrDefault("uniqueUsers", 0)
            },
            LastUpdated = DateTime.UtcNow
        });
    }

    // ============ BULK IMPORT STUDENTS ============

    [HttpPost("import-students")]
    public async Task<IActionResult> ImportStudents([FromForm] BulkUserImportDto dto)
    {
        if (dto.ExcelFile == null || dto.ExcelFile.Length == 0)
            return BadRequest(new { message = "Please upload a valid file" });

        var allowedExtensions = new[] { ".xlsx", ".xls", ".csv" };
        var fileExtension = Path.GetExtension(dto.ExcelFile.FileName).ToLower();

        if (!allowedExtensions.Contains(fileExtension))
            return BadRequest(new { message = "Only Excel files (.xlsx, .xls) and CSV files (.csv) are allowed" });

        try
        {
            var result = await _excelImportService.ImportStudentsFromFileAsync(dto.ExcelFile);

            if (result.SuccessCount == 0 && result.Errors.Count > 0)
                return BadRequest(new { message = "No students were imported", result });

            return Ok(new { 
                message = $"Successfully imported {result.SuccessCount} student(s). {result.FailedCount} failed.", 
                result 
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error importing students");
            return StatusCode(500, new { message = "Failed to import students", error = ex.Message });
        }
    }

    // ============ USER MANAGEMENT ============

    [HttpGet("users")]
    public async Task<IActionResult> GetAllUsers(
        [FromQuery] string? search,
        [FromQuery] string? role = null,
        [FromQuery] bool? isActive = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = _context.Users.AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(u =>
                u.Email.Contains(search) ||
                u.FirstName.Contains(search) ||
                u.LastName.Contains(search) ||
                u.Username.Contains(search) ||
                (u.StudentId != null && u.StudentId.Contains(search)));
        }

        if (!string.IsNullOrWhiteSpace(role))
            query = query.Where(u => u.Role == role);

        if (isActive.HasValue)
            query = query.Where(u => u.IsActive == isActive.Value);

        var totalCount = await query.CountAsync();
        var users = await query
            .OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new UserListDto
            {
                Id = u.Id,
                Email = u.Email,
                Username = u.Username,
                FirstName = u.FirstName,
                LastName = u.LastName,
                UserType = "User",
                Role = u.Role,
                Department = u.Department,
                StudentId = u.StudentId,
                PhoneNumber = u.PhoneNumber,
                IsActive = u.IsActive,
                AccountLocked = u.AccountLocked,
                FailedLoginAttempts = u.FailedLoginAttempts,
                LastLoginAt = u.LastLoginAt,
                CreatedAt = u.CreatedAt
            })
            .ToListAsync();

        return Ok(new
        {
            users,
            pagination = new
            {
                currentPage = page,
                pageSize,
                totalCount,
                totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
            }
        });
    }

    [HttpGet("users/{id}")]
    public async Task<IActionResult> GetUserById(int id)
    {
        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
            return NotFound(new { message = "User not found" });

        var loginHistory = await _loginLogRepo.GetLogsByUserAsync(user.Email, user.Id, "User");

        return Ok(new
        {
            user = new
            {
                id = user.Id,
                studentId = user.StudentId,
                username = user.Username,
                firstName = user.FirstName,
                lastName = user.LastName,
                email = user.Email,
                phoneNumber = user.PhoneNumber,
                address = user.Address,
                role = user.Role,
                department = user.Department,
                isActive = user.IsActive,
                isFirstLogin = user.IsFirstLogin,
                accountLocked = user.AccountLocked,
                accountLockedUntil = user.AccountLockedUntil,
                failedLoginAttempts = user.FailedLoginAttempts,
                emailVerified = user.EmailVerified,
                lastLoginAt = user.LastLoginAt,
                createdAt = user.CreatedAt
            },
            loginHistory = loginHistory.Take(10).Select(l => new
            {
                loginAt = l.LoginAt,
                ipAddress = l.IpAddress,
                deviceInfo = l.DeviceInfo,
                success = l.Success,
                failureReason = l.FailureReason
            })
        });
    }

    [HttpPost("users")]
    public async Task<IActionResult> CreateUser([FromBody] AdminCreateUserDto dto)
    {
        var adminId = GetAdminId();
        var result = await _userMgmt.CreateUserAsync(dto, adminId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    // ============ ACCOUNT STATUS CONTROL ============

    [HttpPut("users/{id}/status")]
    public async Task<IActionResult> UpdateUserStatus(int id, [FromBody] UpdateUserStatusDto dto)
    {
        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
            return NotFound(new { message = "User not found" });

        user.IsActive = dto.IsActive;
        user.UpdatedAt = DateTime.UtcNow;

        if (!dto.IsActive)
        {
            user.AccountLocked = true;
            user.AccountLockedUntil = DateTime.UtcNow.AddYears(1);
        }
        else
        {
            user.AccountLocked = false;
            user.AccountLockedUntil = null;
            user.FailedLoginAttempts = 0;
        }

        await _userRepo.UpdateAsync(user);

        return Ok(new
        {
            message = $"User account {(dto.IsActive ? "activated" : "deactivated")} successfully",
            user = new { id = user.Id, email = user.Email, isActive = user.IsActive }
        });
    }

    [HttpPost("users/{id}/unlock")]
    public async Task<IActionResult> UnlockUserAccount(int id)
    {
        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
            return NotFound(new { message = "User not found" });

        user.AccountLocked = false;
        user.AccountLockedUntil = null;
        user.FailedLoginAttempts = 0;
        user.UpdatedAt = DateTime.UtcNow;

        await _userRepo.UpdateAsync(user);

        return Ok(new { message = "User account unlocked successfully" });
    }

    // ============ PASSWORD RESET BY ADMIN ============

    [HttpPost("users/{id}/reset-password")]
    public async Task<IActionResult> ResetUserPassword(int id, [FromBody] ResetUserPasswordDto dto)
    {
        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
            return NotFound(new { message = "User not found" });

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        user.IsFirstLogin = true;
        user.MustChangePassword = true;
        user.UpdatedAt = DateTime.UtcNow;

        await _userRepo.UpdateAsync(user);

        if (dto.SendEmail)
        {
            try
            {
                await _emailService.SendStudentCredentialsAsync(
                    user.Email, user.FirstName, user.StudentId ?? "N/A", dto.NewPassword);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send password reset email");
            }
        }

        return Ok(new { message = "Password reset successfully" });
    }

    [HttpPut("users/{id}/role")]
    public async Task<IActionResult> UpdateUserRole(int id, [FromBody] UpdateUserRoleDto dto)
    {
        if (!UserRoles.IsValidRole(dto.Role))
            return BadRequest(new { message = $"Invalid role. Must be one of: {string.Join(", ", UserRoles.AllRoles)}" });

        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
            return NotFound(new { message = "User not found" });

        user.Role = dto.Role;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepo.UpdateAsync(user);

        return Ok(new
        {
            message = $"User role updated to '{dto.Role}' successfully",
            user = new { id = user.Id, email = user.Email, role = user.Role }
        });
    }

    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        var result = await _userMgmt.DeleteUserAsync(id, GetAdminId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    // ============ LOGIN ANALYTICS ============

    [HttpGet("login-logs")]
    public async Task<IActionResult> GetLoginLogs([FromQuery] int count = 50)
    {
        var logs = await _loginLogRepo.GetRecentLogsAsync(count);

        return Ok(new
        {
            logs = logs.Select(l => new
            {
                id = l.Id,
                email = l.Email,
                userType = l.UserType,
                ipAddress = l.IpAddress,
                deviceInfo = l.DeviceInfo,
                success = l.Success,
                failureReason = l.FailureReason,
                loginAt = l.LoginAt
            })
        });
    }

    [HttpGet("login-analytics")]
    public async Task<IActionResult> GetLoginAnalytics([FromQuery] int days = 7)
    {
        var fromDate = DateTime.UtcNow.AddDays(-days);
        var stats = await _loginLogRepo.GetLoginStatsAsync(fromDate, DateTime.UtcNow);

        return Ok(new
        {
            period = $"Last {days} days",
            analytics = stats
        });
    }

    // ============ DOWNLOAD IMPORT TEMPLATES ============

    [HttpGet("download-template")]
    public IActionResult DownloadTemplate([FromQuery] string format = "csv")
    {
        var csvContent = "StudentId,FirstName,LastName,Email,PhoneNumber,Department,Role\n" +
                        "S2024001,John,Doe,john.doe@university.edu,+1234567890,Computer Science,NormalStudent\n" +
                        "S2024002,Jane,Smith,jane.smith@university.edu,+1234567891,Engineering,MediaClub\n" +
                        "S2024003,Bob,Wilson,bob.wilson@university.edu,+1234567892,Arts,SportsClub\n" +
                        "S2024004,Alice,Brown,alice.brown@university.edu,+1234567893,Business,EventManagement\n";

        if (format.ToLower() == "xlsx")
        {
            using var workbook = new ClosedXML.Excel.XLWorkbook();
            var worksheet = workbook.Worksheets.Add("Students");
            
            // Headers
            var headers = new[] { "StudentId", "FirstName", "LastName", "Email", "PhoneNumber", "Department", "Role" };
            for (int i = 0; i < headers.Length; i++)
            {
                worksheet.Cell(1, i + 1).Value = headers[i];
                worksheet.Cell(1, i + 1).Style.Font.Bold = true;
                worksheet.Cell(1, i + 1).Style.Fill.BackgroundColor = ClosedXML.Excel.XLColor.LightBlue;
            }
            
            // Sample data
            var sampleData = new[]
            {
                new[] { "S2024001", "John", "Doe", "john.doe@university.edu", "+1234567890", "Computer Science", "NormalStudent" },
                new[] { "S2024002", "Jane", "Smith", "jane.smith@university.edu", "+1234567891", "Engineering", "MediaClub" },
                new[] { "S2024003", "Bob", "Wilson", "bob.wilson@university.edu", "+1234567892", "Arts", "SportsClub" },
                new[] { "S2024004", "Alice", "Brown", "alice.brown@university.edu", "+1234567893", "Business", "EventManagement" }
            };
            
            for (int row = 0; row < sampleData.Length; row++)
            {
                for (int col = 0; col < sampleData[row].Length; col++)
                {
                    worksheet.Cell(row + 2, col + 1).Value = sampleData[row][col];
                }
            }
            
            worksheet.Columns().AdjustToContents();
            
            using var stream = new MemoryStream();
            workbook.SaveAs(stream);
            return File(stream.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "student_import_template.xlsx");
        }

        var bytes = System.Text.Encoding.UTF8.GetBytes(csvContent);
        return File(bytes, "text/csv", "student_import_template.csv");
    }

    // ============ ADMIN MANAGEMENT (Super Admin Only) ============

    [HttpPost("create-admin")]
    public async Task<IActionResult> CreateAdmin([FromBody] CreateAdminDto dto)
    {
        var currentAdminId = GetAdminId();
        var currentAdmin = await _adminRepo.GetByIdAsync(currentAdminId);

        if (currentAdmin == null || currentAdmin.Role != "superadmin")
            return Forbid();

        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var (isValidEmail, emailMessage) = await _emailValidationService.ValidateRealEmailAsync(dto.Email);
        if (!isValidEmail)
            return BadRequest(new { message = emailMessage });

        var existingUser = await _userRepo.GetByEmailAsync(dto.Email);
        var existingAdmin = await _adminRepo.GetByEmailAsync(dto.Email);
        if (existingUser != null || existingAdmin != null)
            return BadRequest(new { message = "Email address is already in use" });

        var password = string.IsNullOrEmpty(dto.Password)
            ? GenerateSecurePassword()
            : dto.Password;

        var passwordHash = BCrypt.Net.BCrypt.HashPassword(password);

        var admin = new Admin
        {
            Email = dto.Email,
            PasswordHash = passwordHash,
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            Department = dto.Department,
            Role = dto.Role ?? "admin",
            EmailVerified = true,
            ApprovalStatus = "approved",
            IsFirstLogin = true,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        await _adminRepo.CreateAsync(admin);

        if (dto.SendEmail)
        {
            try
            {
                await _emailService.SendAdminCredentialsAsync(
                    dto.Email, dto.FirstName, password, dto.Role == "superadmin");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send admin credentials email");
            }
        }

        return Ok(new
        {
            message = $"Admin account created successfully{(dto.SendEmail ? ". Credentials sent via email" : "")}.",
            password,
            admin = new
            {
                id = admin.Id,
                email = admin.Email,
                fullName = $"{admin.FirstName} {admin.LastName}",
                department = admin.Department,
                role = admin.Role,
                generatedPassword = password,
                emailSent = dto.SendEmail
            }
        });
    }

    [HttpGet("admins")]
    public async Task<IActionResult> GetAllAdmins([FromQuery] string? search)
    {
        var currentAdminId = GetAdminId();
        var currentAdmin = await _adminRepo.GetByIdAsync(currentAdminId);
        if (currentAdmin == null || currentAdmin.Role != "superadmin")
            return Forbid();

        var query = _context.Admins.AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(a =>
                a.Email.Contains(search) ||
                a.FirstName.Contains(search) ||
                a.LastName.Contains(search));
        }

        var admins = await query
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new AdminListDto
            {
                Id = a.Id,
                FullName = $"{a.FirstName} {a.LastName}",
                Email = a.Email,
                Role = a.Role,
                Department = a.Department,
                IsActive = a.IsActive,
                AccountLocked = a.AccountLocked,
                LastLoginAt = a.LastLoginAt,
                CreatedAt = a.CreatedAt
            })
            .ToListAsync();

        return Ok(new { admins });
    }

    [HttpPut("admins/{id}/status")]
    public async Task<IActionResult> UpdateAdminStatus(int id, [FromBody] UpdateUserStatusDto dto)
    {
        var currentAdminId = GetAdminId();
        var currentAdmin = await _adminRepo.GetByIdAsync(currentAdminId);
        if (currentAdmin == null || currentAdmin.Role != "superadmin")
            return Forbid();

        var admin = await _adminRepo.GetByIdAsync(id);
        if (admin == null)
            return NotFound(new { message = "Admin not found" });

        if (id == currentAdminId)
            return BadRequest(new { message = "You cannot deactivate your own account" });

        admin.IsActive = dto.IsActive;
        admin.UpdatedAt = DateTime.UtcNow;
        if (!dto.IsActive) admin.AccountLocked = true;
        else { admin.AccountLocked = false; admin.AccountLockedUntil = null; admin.FailedLoginAttempts = 0; }

        await _adminRepo.UpdateAsync(admin);

        return Ok(new { message = $"Admin account {(dto.IsActive ? "activated" : "deactivated")} successfully" });
    }

    [HttpDelete("admins/{id}")]
    public async Task<IActionResult> DeleteAdmin(int id)
    {
        var currentAdminId = GetAdminId();
        var currentAdmin = await _adminRepo.GetByIdAsync(currentAdminId);
        if (currentAdmin == null || currentAdmin.Role != "superadmin")
            return Forbid();

        var admin = await _adminRepo.GetByIdAsync(id);
        if (admin == null)
            return NotFound(new { message = "Admin not found" });

        if (id == currentAdminId)
            return BadRequest(new { message = "You cannot delete your own account" });

        if (admin.Role == "superadmin")
        {
            var superAdminCount = await _context.Admins.CountAsync(a => a.Role == "superadmin");
            if (superAdminCount <= 1)
                return BadRequest(new { message = "Cannot delete the last super admin" });
        }

        await _adminRepo.DeleteAsync(id);
        return Ok(new { message = "Admin deleted successfully" });
    }

    // ============ ADMIN PASSWORD CHANGE WITH OTP ============

    [HttpPost("change-password/request-otp")]
    public async Task<IActionResult> RequestPasswordChangeOTP()
    {
        try
        {
            var adminId = GetAdminId();
            var admin = await _adminRepo.GetByIdAsync(adminId);
            if (admin == null)
                return NotFound(new { message = "Admin not found" });

            var otpCode = new Random().Next(100000, 999999).ToString();

            var existingOTPs = await _context.EmailOTPs
                .Where(o => o.Email == admin.Email && o.Purpose == "admin-password-change" && !o.IsVerified)
                .ToListAsync();
            _context.EmailOTPs.RemoveRange(existingOTPs);

            var otp = new EmailOTP
            {
                Email = admin.Email,
                OtpCode = otpCode,
                Purpose = "admin-password-change",
                ExpiresAt = DateTime.UtcNow.AddMinutes(10),
                CreatedAt = DateTime.UtcNow
            };

            _context.EmailOTPs.Add(otp);
            await _context.SaveChangesAsync();

            try
            {
                await _emailService.SendPasswordResetOTPAsync(admin.Email, otpCode, admin.FirstName);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send password change OTP");
            }

            return Ok(new
            {
                message = "Verification code sent to your email address",
                email = admin.Email[..3] + "***" + admin.Email[admin.Email.IndexOf('@')..]
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in RequestPasswordChangeOTP");
            return StatusCode(500, new { message = "An error occurred. Please try again." });
        }
    }

    [HttpPost("change-password/verify-otp")]
    public async Task<IActionResult> VerifyPasswordChangeOTP([FromBody] AdminPasswordVerifyOTPDto dto)
    {
        var adminId = GetAdminId();
        var admin = await _adminRepo.GetByIdAsync(adminId);
        if (admin == null)
            return NotFound(new { message = "Admin not found" });

        var otp = await _context.EmailOTPs
            .Where(o => o.Email == admin.Email && o.OtpCode == dto.OtpCode && o.Purpose == "admin-password-change" && !o.IsVerified)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefaultAsync();

        if (otp == null)
            return BadRequest(new { message = "Invalid verification code" });

        if (otp.IsExpired())
            return BadRequest(new { message = "Verification code has expired. Please request a new one." });

        if (otp.Attempts >= otp.MaxAttempts)
            return BadRequest(new { message = "Too many attempts. Please request a new verification code." });

        otp.Attempts++;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Verification code verified successfully. You can now change your password." });
    }

    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePasswordWithOTP([FromBody] AdminPasswordChangeDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(new { message = "Validation failed", errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage) });

        var adminId = GetAdminId();
        var admin = await _adminRepo.GetByIdAsync(adminId);
        if (admin == null)
            return NotFound(new { message = "Admin not found" });

        var otp = await _context.EmailOTPs
            .Where(o => o.Email == admin.Email && o.OtpCode == dto.OtpCode && o.Purpose == "admin-password-change" && !o.IsVerified)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefaultAsync();

        if (otp == null)
            return BadRequest(new { message = "Invalid verification code" });

        if (otp.IsExpired())
            return BadRequest(new { message = "Verification code has expired." });

        admin.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        admin.UpdatedAt = DateTime.UtcNow;
        await _adminRepo.UpdateAsync(admin);

        otp.IsVerified = true;
        otp.VerifiedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        // Revoke all tokens for security
        var tokens = await _context.RefreshTokens
            .Where(rt => rt.UserId == adminId && rt.UserType == "Admin" && !rt.IsRevoked)
            .ToListAsync();
        foreach (var t in tokens) { t.IsRevoked = true; t.RevokedAt = DateTime.UtcNow; }
        await _context.SaveChangesAsync();

        try
        {
            await _emailService.SendPasswordChangedNotificationAsync(admin.Email, admin.FirstName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send password changed notification");
        }

        return Ok(new { message = "Password changed successfully! Please log in again.", requireRelogin = true });
    }

    // ============ ACTIVITY LOGS ============

    [HttpGet("activity-logs")]
    public async Task<IActionResult> GetActivityLogs([FromQuery] int count = 50)
    {
        var logs = await _activityLogRepo.GetRecentAsync(count);
        return Ok(logs);
    }

    // ============ HELPERS ============

    private int GetAdminId()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                  ?? User.FindFirst("sub")?.Value
                  ?? User.FindFirst("userId")?.Value;
        return int.TryParse(sub, out var id) ? id : 0;
    }

    private static string GenerateSecurePassword()
    {
        const string upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const string lower = "abcdefghijklmnopqrstuvwxyz";
        const string digits = "0123456789";
        const string special = "@#$%^&*";

        var rng = new Random();
        var pw = new char[12];
        pw[0] = upper[rng.Next(upper.Length)];
        pw[1] = lower[rng.Next(lower.Length)];
        pw[2] = digits[rng.Next(digits.Length)];
        pw[3] = special[rng.Next(special.Length)];

        var all = upper + lower + digits + special;
        for (int i = 4; i < pw.Length; i++)
            pw[i] = all[rng.Next(all.Length)];

        return new string(pw.OrderBy(_ => rng.Next()).ToArray());
    }
}
