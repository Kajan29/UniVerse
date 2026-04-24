using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services.Admin;
using UniVerse.Api.Services.Auth;
using UniVerse.Api.Services.Email;
using System.Security.Claims;
using System.Data.Common;
using System.Diagnostics;
using AdminModel = UniVerse.Api.Models.Authentication.Admin;

namespace UniVerse.Api.Controllers.Admin;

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

    // ============ ADMIN PROFILE ============

    /// <summary>
    /// Get current admin profile
    /// </summary>
    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        var adminId = GetAdminId();
        var admin = await _adminRepo.GetByIdAsync(adminId);
        if (admin == null)
            return NotFound(new { message = "Admin not found" });

        return Ok(new
        {
            id = admin.Id,
            email = admin.Email,
            firstName = admin.FirstName,
            lastName = admin.LastName,
            department = admin.Department,
            role = admin.Role,
            isActive = admin.IsActive,
            createdAt = admin.CreatedAt,
            lastLoginAt = admin.LastLoginAt
        });
    }

    /// <summary>
    /// Update current admin profile
    /// </summary>
    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
    {
        var adminId = GetAdminId();
        var admin = await _adminRepo.GetByIdAsync(adminId);
        if (admin == null)
            return NotFound(new { message = "Admin not found" });

        if (!string.IsNullOrWhiteSpace(dto.FirstName))
            admin.FirstName = dto.FirstName;
        if (!string.IsNullOrWhiteSpace(dto.LastName))
            admin.LastName = dto.LastName;
        if (!string.IsNullOrWhiteSpace(dto.Department))
            admin.Department = dto.Department;

        admin.UpdatedAt = DateTime.UtcNow;
        await _adminRepo.UpdateAsync(admin);

        return Ok(new { message = "Profile updated successfully" });
    }

    /// <summary>
    /// Change password with current password verification (no OTP)
    /// </summary>
    [HttpPost("profile/change-password")]
    public async Task<IActionResult> ChangePasswordSimple([FromBody] SimplePasswordChangeDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(new { message = "Validation failed" });

        var adminId = GetAdminId();
        var admin = await _adminRepo.GetByIdAsync(adminId);
        if (admin == null)
            return NotFound(new { message = "Admin not found" });

        // Verify current password
        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, admin.PasswordHash))
            return BadRequest(new { message = "Current password is incorrect" });

        // Validate new password
        if (dto.NewPassword.Length < 8)
            return BadRequest(new { message = "Password must be at least 8 characters" });

        admin.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        admin.MustChangePassword = false;
        admin.IsFirstLogin = false;
        admin.UpdatedAt = DateTime.UtcNow;
        await _adminRepo.UpdateAsync(admin);

        _logger.LogInformation("Admin {AdminId} changed password successfully", adminId);

        return Ok(new { message = "Password changed successfully" });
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

        // Count users with no club memberships as normal students
        var normalStudents = await _context.Users.CountAsync(u => !u.ClubMemberships.Any(m => m.IsActive));
        
        // Count club memberships (a user can be in multiple clubs)
        var mediaClub = await _context.ClubMemberships.CountAsync(m => m.ClubType == Clubs.MediaClub && m.IsActive);
        var sportsClub = await _context.ClubMemberships.CountAsync(m => m.ClubType == Clubs.SportsClub && m.IsActive);
        var eventMgmt = await _context.ClubMemberships.CountAsync(m => m.ClubType == Clubs.EventManagement && m.IsActive);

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

    [HttpGet("database/settings")]
    public async Task<IActionResult> GetDatabaseSettings(CancellationToken cancellationToken)
    {
        var providerName = _context.Database.ProviderName ?? "Unknown";
        var provider = providerName.Contains("Npgsql", StringComparison.OrdinalIgnoreCase)
            ? "PostgreSQL"
            : providerName.Contains("MySql", StringComparison.OrdinalIgnoreCase)
                ? "MySQL"
                : providerName;

        var connectionStringMasked = MaskConnectionString(_context.Database.GetConnectionString() ?? string.Empty);

        var canConnect = false;
        long? retrieveSpeedMs = null;
        string? checkError = null;

        try
        {
            canConnect = await _context.Database.CanConnectAsync(cancellationToken);

            if (canConnect)
            {
                var connection = _context.Database.GetDbConnection();
                var shouldCloseConnection = connection.State != System.Data.ConnectionState.Open;

                try
                {
                    if (shouldCloseConnection)
                    {
                        await connection.OpenAsync(cancellationToken);
                    }

                    await using var command = connection.CreateCommand();
                    command.CommandText = "SELECT 1";

                    var stopwatch = Stopwatch.StartNew();
                    await command.ExecuteScalarAsync(cancellationToken);
                    stopwatch.Stop();

                    retrieveSpeedMs = stopwatch.ElapsedMilliseconds;
                }
                finally
                {
                    if (shouldCloseConnection && connection.State == System.Data.ConnectionState.Open)
                    {
                        await connection.CloseAsync();
                    }
                }
            }
        }
        catch (Exception ex)
        {
            canConnect = false;
            checkError = ex.Message;
        }

        return Ok(new
        {
            provider,
            providerName,
            canConnect,
            retrieveSpeedMs,
            connectionStringMasked,
            checkedAtUtc = DateTime.UtcNow,
            checkError
        });
    }

    private static string MaskConnectionString(string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            return string.Empty;
        }

        try
        {
            var builder = new DbConnectionStringBuilder
            {
                ConnectionString = connectionString
            };

            if (builder.ContainsKey("Password"))
            {
                builder["Password"] = "***";
            }

            if (builder.ContainsKey("Pwd"))
            {
                builder["Pwd"] = "***";
            }

            return builder.ConnectionString;
        }
        catch
        {
            return "***";
        }
    }

    /// <summary>
    /// Get user growth data for charts (last 12 months)
    /// </summary>
    [HttpGet("user-growth")]
    public async Task<IActionResult> GetUserGrowth()
    {
        var now = DateTime.UtcNow;
        var monthsData = new List<object>();
        
        // Get last 12 months of user registration data
        for (int i = 11; i >= 0; i--)
        {
            var monthStart = new DateTime(now.Year, now.Month, 1).AddMonths(-i);
            var monthEnd = monthStart.AddMonths(1);
            
            var usersCreatedByMonth = await _context.Users
                .CountAsync(u => u.CreatedAt < monthEnd);
            
            monthsData.Add(new
            {
                month = monthStart.ToString("MMM"),
                year = monthStart.Year,
                users = usersCreatedByMonth
            });
        }
        
        return Ok(monthsData);
    }

    /// <summary>
    /// Get user distribution by status and role
    /// </summary>
    [HttpGet("user-distribution")]
    public async Task<IActionResult> GetUserDistribution()
    {
        var totalUsers = await _context.Users.CountAsync();
        var activeUsers = await _context.Users.CountAsync(u => u.IsActive && !u.AccountLocked);
        var blockedUsers = await _context.Users.CountAsync(u => u.AccountLocked);
        var pendingUsers = await _context.Users.CountAsync(u => !u.IsActive && !u.AccountLocked);
        
        var normalStudents = await _context.Users.CountAsync(u => !u.ClubMemberships.Any(m => m.IsActive));
        var mediaClub = await _context.ClubMemberships.CountAsync(m => m.ClubType == Clubs.MediaClub && m.IsActive);
        var sportsClub = await _context.ClubMemberships.CountAsync(m => m.ClubType == Clubs.SportsClub && m.IsActive);
        var eventMgmt = await _context.ClubMemberships.CountAsync(m => m.ClubType == Clubs.EventManagement && m.IsActive);
        
        return Ok(new
        {
            byStatus = new[]
            {
                new { name = "Active", value = activeUsers, color = "#22c55e" },
                new { name = "Blocked", value = blockedUsers, color = "#ef4444" },
                new { name = "Pending", value = pendingUsers, color = "#eab308" }
            },
            byRole = new[]
            {
                new { name = "Normal Students", value = normalStudents, color = "#3b82f6" },
                new { name = "Media Club", value = mediaClub, color = "#8b5cf6" },
                new { name = "Sports Club", value = sportsClub, color = "#22c55e" },
                new { name = "Event Mgmt", value = eventMgmt, color = "#f97316" }
            },
            total = totalUsers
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
        [FromQuery] string? clubType = null,
        [FromQuery] string? status = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        // Debug: Log total user count
        var totalInDb = await _context.Users.CountAsync();
        _logger.LogInformation("[DEBUG] Total users in DB: {Count}", totalInDb);
        
        var query = _context.Users.Include(u => u.ClubMemberships).AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(u =>
                u.Email.Contains(search) ||
                u.FirstName.Contains(search) ||
                u.LastName.Contains(search) ||
                u.Username.Contains(search) ||
                (u.StudentId != null && u.StudentId.Contains(search)));
        }

        // Handle role filter - support both new roles and legacy club names
        if (!string.IsNullOrWhiteSpace(role))
        {
            var roleLower = role.ToLower();
            
            // If role is a club name, filter by club membership instead
            if (roleLower == "mediaclub" || roleLower == "sportsclub" || roleLower == "eventmanagement")
            {
                // Convert role to proper case for comparison
                var normalizedRole = role switch
                {
                    var r when r.Equals("MediaClub", StringComparison.OrdinalIgnoreCase) => Clubs.MediaClub,
                    var r when r.Equals("SportsClub", StringComparison.OrdinalIgnoreCase) => Clubs.SportsClub,
                    var r when r.Equals("EventManagement", StringComparison.OrdinalIgnoreCase) => Clubs.EventManagement,
                    _ => role
                };
                query = query.Where(u => u.ClubMemberships.Any(m => m.ClubType == normalizedRole && m.IsActive));
            }
            else if (role.Equals(UserRoles.NormalStudent, StringComparison.OrdinalIgnoreCase))
            {
                // Normal students have no active club memberships
                query = query.Where(u => !u.ClubMemberships.Any(m => m.IsActive));
            }
            else if (role.Equals(UserRoles.ClubMember, StringComparison.OrdinalIgnoreCase))
            {
                // Club members have at least one active club membership
                query = query.Where(u => u.ClubMemberships.Any(m => m.IsActive));
            }
            else
            {
                query = query.Where(u => u.Role == role);
            }
        }

        // Filter by club membership (explicit clubType parameter)
        if (!string.IsNullOrWhiteSpace(clubType))
        {
            var normalizedClubType = clubType switch
            {
                var c when c.Equals("MediaClub", StringComparison.OrdinalIgnoreCase) => Clubs.MediaClub,
                var c when c.Equals("SportsClub", StringComparison.OrdinalIgnoreCase) => Clubs.SportsClub,
                var c when c.Equals("EventManagement", StringComparison.OrdinalIgnoreCase) => Clubs.EventManagement,
                _ => clubType
            };
            query = query.Where(u => u.ClubMemberships.Any(m => m.ClubType == normalizedClubType && m.IsActive));
        }

        // Filter by status (Active, Blocked, Pending)
        if (!string.IsNullOrWhiteSpace(status))
        {
            if (status.Equals("Active", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(u => u.IsActive && !u.AccountLocked);
            }
            else if (status.Equals("Blocked", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(u => u.AccountLocked);
            }
            else if (status.Equals("Pending", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(u => !u.IsActive && !u.AccountLocked);
            }
        }

        var totalCount = await query.CountAsync();
        
        // Get global stats (unaffected by filters) for the stats display
        var totalUsersGlobal = await _context.Users.CountAsync();
        var activeUsersGlobal = await _context.Users.CountAsync(u => u.IsActive && !u.AccountLocked);
        var blockedUsersGlobal = await _context.Users.CountAsync(u => u.AccountLocked);
        var pendingUsersGlobal = await _context.Users.CountAsync(u => !u.IsActive && !u.AccountLocked);
        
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
                ClubMemberships = u.ClubMemberships.Where(m => m.IsActive).Select(m => new ClubMembershipDto
                {
                    Id = m.Id,
                    ClubType = m.ClubType,
                    Position = m.Position,
                    IsActive = m.IsActive,
                    JoinedAt = m.JoinedAt
                }).ToList(),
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
            },
            stats = new
            {
                total = totalUsersGlobal,
                active = activeUsersGlobal,
                blocked = blockedUsersGlobal,
                pending = pendingUsersGlobal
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
                clubPosition = user.ClubPosition,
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
        if (!ModelState.IsValid)
        {
            var errors = ModelState
                .Where(x => x.Value?.Errors.Count > 0)
                .ToDictionary(
                    x => x.Key,
                    x => x.Value!.Errors.Select(e => e.ErrorMessage).ToArray()
                );

            return BadRequest(new
            {
                message = "Validation failed",
                errors
            });
        }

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

        var normalizedReason = string.IsNullOrWhiteSpace(dto.Reason) ? null : dto.Reason.Trim();
        if (!dto.IsActive && string.IsNullOrWhiteSpace(normalizedReason))
            return BadRequest(new { message = "Reason is required when blocking a user account." });

        bool? emailNotificationSent = null;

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

        if (!dto.IsActive && normalizedReason != null)
        {
            try
            {
                emailNotificationSent = await _emailService.SendAccountBlockedNotificationAsync(user.Email, user.FirstName, normalizedReason);
            }
            catch (Exception ex)
            {
                emailNotificationSent = false;
                _logger.LogWarning(ex, "Failed to send account blocked notification email to user {UserId}", user.Id);
            }
        }

        return Ok(new
        {
            message = $"User account {(dto.IsActive ? "activated" : "deactivated")} successfully",
            user = new { id = user.Id, email = user.Email, isActive = user.IsActive },
            emailNotificationSent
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
        // Reset position if changing to normal student
        if (dto.Role == UserRoles.NormalStudent)
        {
            user.ClubPosition = ClubPositions.None;
        }
        // Set default member position if changing to a club and position is None
        else if (user.ClubPosition == ClubPositions.None)
        {
            user.ClubPosition = ClubPositions.Member;
        }
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepo.UpdateAsync(user);

        return Ok(new
        {
            message = $"User role updated to '{dto.Role}' successfully",
            user = new { id = user.Id, email = user.Email, role = user.Role, clubPosition = user.ClubPosition }
        });
    }

    [HttpPut("users/{id}/club-position")]
    public async Task<IActionResult> UpdateUserClubPosition(int id, [FromBody] UpdateUserClubPositionDto dto)
    {
        if (!ClubPositions.IsValidPosition(dto.ClubPosition))
            return BadRequest(new { message = $"Invalid position. Must be one of: {string.Join(", ", ClubPositions.AllPositions)}" });

        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
            return NotFound(new { message = "User not found" });

        // Only allow position change for club members
        if (user.Role == UserRoles.NormalStudent && dto.ClubPosition != ClubPositions.None)
            return BadRequest(new { message = "Cannot assign club position to a normal student. Change their role to a club first." });

        user.ClubPosition = dto.ClubPosition;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepo.UpdateAsync(user);

        return Ok(new
        {
            message = $"User position updated to '{ClubPositions.GetDisplayName(dto.ClubPosition)}' successfully",
            user = new { id = user.Id, email = user.Email, role = user.Role, clubPosition = user.ClubPosition }
        });
    }

    [HttpPut("users/{id}/role-and-position")]
    public async Task<IActionResult> UpdateUserRoleAndPosition(int id, [FromBody] UpdateUserRoleAndPositionDto dto)
    {
        if (!UserRoles.IsValidRole(dto.Role))
            return BadRequest(new { message = $"Invalid role. Must be one of: {string.Join(", ", UserRoles.AllRoles)}" });

        if (!ClubPositions.IsValidPosition(dto.ClubPosition))
            return BadRequest(new { message = $"Invalid position. Must be one of: {string.Join(", ", ClubPositions.AllPositions)}" });

        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
            return NotFound(new { message = "User not found" });

        // Validate position for role
        if (dto.Role == UserRoles.NormalStudent && dto.ClubPosition != ClubPositions.None)
            return BadRequest(new { message = "Normal students cannot have a club position." });

        if (dto.Role != UserRoles.NormalStudent && dto.ClubPosition == ClubPositions.None)
            dto.ClubPosition = ClubPositions.Member; // Default to member for club roles

        user.Role = dto.Role;
        user.ClubPosition = dto.ClubPosition;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepo.UpdateAsync(user);

        return Ok(new
        {
            message = $"User updated to '{dto.Role}' - '{ClubPositions.GetDisplayName(dto.ClubPosition)}' successfully",
            user = new { id = user.Id, email = user.Email, role = user.Role, clubPosition = user.ClubPosition }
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

        // Normalize email
        dto.Email = dto.Email.Trim().ToLowerInvariant();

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

        var admin = new AdminModel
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

    // ============ CLUB MEMBERSHIP MANAGEMENT ============

    /// <summary>
    /// Get user with all their club memberships
    /// </summary>
    [HttpGet("users/{userId}/memberships")]
    public async Task<IActionResult> GetUserMemberships(int userId)
    {
        var user = await _context.Users
            .Include(u => u.ClubMemberships)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
            return NotFound(new { message = "User not found" });

        return Ok(new UserWithMembershipsDto
        {
            Id = user.Id,
            Email = user.Email,
            Username = user.Username,
            FirstName = user.FirstName,
            LastName = user.LastName,
            Department = user.Department,
            StudentId = user.StudentId,
            PhoneNumber = user.PhoneNumber,
            IsActive = user.IsActive,
            AccountLocked = user.AccountLocked,
            LastLoginAt = user.LastLoginAt,
            CreatedAt = user.CreatedAt,
            ClubMemberships = user.ClubMemberships
                .Where(m => m.IsActive)
                .Select(m => new ClubMembershipDto
                {
                    Id = m.Id,
                    UserId = m.UserId,
                    ClubType = m.ClubType,
                    ClubDisplayName = Models.Clubs.GetDisplayName(m.ClubType),
                    Position = m.Position,
                    PositionDisplayName = Models.ClubPositions.GetDisplayName(m.Position),
                    JoinedAt = m.JoinedAt,
                    PositionUpdatedAt = m.PositionUpdatedAt,
                    IsActive = m.IsActive
                }).ToList()
        });
    }

    /// <summary>
    /// Add user to a club
    /// </summary>
    [HttpPost("users/{userId}/memberships")]
    public async Task<IActionResult> AddUserToClub(int userId, [FromBody] AddClubMembershipDto dto)
    {
        if (!Models.Clubs.IsValidClub(dto.ClubType))
            return BadRequest(new { message = $"Invalid club type. Must be one of: {string.Join(", ", Models.Clubs.AllClubs)}" });

        if (!Models.ClubPositions.IsValidPosition(dto.Position))
            return BadRequest(new { message = $"Invalid position. Must be one of: {string.Join(", ", Models.ClubPositions.AllPositions)}" });

        var user = await _context.Users
            .Include(u => u.ClubMemberships)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
            return NotFound(new { message = "User not found" });

        // Check if user already has membership in this club
        var existingMembership = user.ClubMemberships.FirstOrDefault(m => m.ClubType == dto.ClubType && m.IsActive);
        if (existingMembership != null)
            return BadRequest(new { message = $"User is already a member of {Models.Clubs.GetDisplayName(dto.ClubType)}" });

        // If position is leadership, check if user has leadership in another club
        if (Models.ClubPositions.IsLeadershipPosition(dto.Position))
        {
            var hasLeadershipElsewhere = user.ClubMemberships
                .Any(m => m.IsActive && m.ClubType != dto.ClubType && Models.ClubPositions.IsLeadershipPosition(m.Position));
            
            if (hasLeadershipElsewhere)
                return BadRequest(new { message = "User already has a leadership position in another club. They can only be added as a Member." });

            // Check if this position is already taken in this club
            var positionTaken = await _context.ClubMemberships
                .AnyAsync(m => m.ClubType == dto.ClubType && m.Position == dto.Position && m.IsActive);
            
            if (positionTaken)
                return BadRequest(new { message = $"The {Models.ClubPositions.GetDisplayName(dto.Position)} position in {Models.Clubs.GetDisplayName(dto.ClubType)} is already taken." });
        }

        var membership = new Models.ClubMembership
        {
            UserId = userId,
            ClubType = dto.ClubType,
            Position = dto.Position,
            JoinedAt = DateTime.UtcNow,
            IsActive = true
        };

        _context.ClubMemberships.Add(membership);
        
        // Update user role if they're becoming a club member
        if (user.Role == UserRoles.NormalStudent)
        {
            user.Role = UserRoles.ClubMember;
        }
        
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = $"User added to {Models.Clubs.GetDisplayName(dto.ClubType)} as {Models.ClubPositions.GetDisplayName(dto.Position)}",
            membership = new ClubMembershipDto
            {
                Id = membership.Id,
                UserId = membership.UserId,
                ClubType = membership.ClubType,
                ClubDisplayName = Models.Clubs.GetDisplayName(membership.ClubType),
                Position = membership.Position,
                PositionDisplayName = Models.ClubPositions.GetDisplayName(membership.Position),
                JoinedAt = membership.JoinedAt,
                IsActive = membership.IsActive
            }
        });
    }

    /// <summary>
    /// Update a user's position in a club
    /// </summary>
    [HttpPut("memberships/{membershipId}")]
    public async Task<IActionResult> UpdateMembershipPosition(int membershipId, [FromBody] UpdateClubMembershipDto dto)
    {
        if (!Models.ClubPositions.IsValidPosition(dto.Position))
            return BadRequest(new { message = $"Invalid position. Must be one of: {string.Join(", ", Models.ClubPositions.AllPositions)}" });

        var membership = await _context.ClubMemberships
            .Include(m => m.User)
            .ThenInclude(u => u!.ClubMemberships)
            .FirstOrDefaultAsync(m => m.Id == membershipId);

        if (membership == null)
            return NotFound(new { message = "Membership not found" });

        // If changing to a leadership position
        if (Models.ClubPositions.IsLeadershipPosition(dto.Position))
        {
            // Check if user has leadership in another club
            var hasLeadershipElsewhere = membership.User!.ClubMemberships
                .Any(m => m.IsActive && m.Id != membershipId && Models.ClubPositions.IsLeadershipPosition(m.Position));
            
            if (hasLeadershipElsewhere)
                return BadRequest(new { message = "User already has a leadership position in another club. They can only be a Member in this club." });

            // Check if this position is already taken in this club
            var positionTaken = await _context.ClubMemberships
                .AnyAsync(m => m.Id != membershipId && m.ClubType == membership.ClubType && m.Position == dto.Position && m.IsActive);
            
            if (positionTaken)
                return BadRequest(new { message = $"The {Models.ClubPositions.GetDisplayName(dto.Position)} position in {Models.Clubs.GetDisplayName(membership.ClubType)} is already taken." });
        }

        membership.Position = dto.Position;
        membership.PositionUpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = $"Position updated to {Models.ClubPositions.GetDisplayName(dto.Position)}",
            membership = new ClubMembershipDto
            {
                Id = membership.Id,
                UserId = membership.UserId,
                ClubType = membership.ClubType,
                ClubDisplayName = Models.Clubs.GetDisplayName(membership.ClubType),
                Position = membership.Position,
                PositionDisplayName = Models.ClubPositions.GetDisplayName(membership.Position),
                JoinedAt = membership.JoinedAt,
                PositionUpdatedAt = membership.PositionUpdatedAt,
                IsActive = membership.IsActive
            }
        });
    }

    /// <summary>
    /// Remove a user from a club
    /// </summary>
    [HttpDelete("memberships/{membershipId}")]
    public async Task<IActionResult> RemoveMembership(int membershipId)
    {
        var membership = await _context.ClubMemberships
            .Include(m => m.User)
            .ThenInclude(u => u!.ClubMemberships)
            .FirstOrDefaultAsync(m => m.Id == membershipId);

        if (membership == null)
            return NotFound(new { message = "Membership not found" });

        _context.ClubMemberships.Remove(membership);

        // If user has no more active memberships, change their role back to NormalStudent
        var remainingMemberships = membership.User!.ClubMemberships.Count(m => m.IsActive && m.Id != membershipId);
        if (remainingMemberships == 0)
        {
            membership.User.Role = UserRoles.NormalStudent;
        }

        await _context.SaveChangesAsync();

        return Ok(new { message = $"User removed from {Models.Clubs.GetDisplayName(membership.ClubType)}" });
    }

    /// <summary>
    /// Set all memberships for a user (replaces existing)
    /// </summary>
    [HttpPut("users/{userId}/memberships")]
    public async Task<IActionResult> SetUserMemberships(int userId, [FromBody] SetUserMembershipsDto dto)
    {
        var user = await _context.Users
            .Include(u => u.ClubMemberships)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
            return NotFound(new { message = "User not found" });

        // Validate all club types and positions
        foreach (var m in dto.Memberships)
        {
            if (!Models.Clubs.IsValidClub(m.ClubType))
                return BadRequest(new { message = $"Invalid club type: {m.ClubType}" });
            if (!Models.ClubPositions.IsValidPosition(m.Position))
                return BadRequest(new { message = $"Invalid position: {m.Position}" });
        }

        // Check for duplicate clubs in request
        var clubTypes = dto.Memberships.Select(m => m.ClubType).ToList();
        if (clubTypes.Count != clubTypes.Distinct().Count())
            return BadRequest(new { message = "Cannot have multiple memberships in the same club" });

        // Check that only one leadership position across all clubs
        var leadershipCount = dto.Memberships.Count(m => Models.ClubPositions.IsLeadershipPosition(m.Position));
        if (leadershipCount > 1)
            return BadRequest(new { message = "A user can only have one leadership position across all clubs" });

        // Check if leadership positions are already taken by others
        foreach (var m in dto.Memberships.Where(m => Models.ClubPositions.IsLeadershipPosition(m.Position)))
        {
            var positionTaken = await _context.ClubMemberships
                .AnyAsync(cm => cm.UserId != userId && cm.ClubType == m.ClubType && cm.Position == m.Position && cm.IsActive);
            
            if (positionTaken)
                return BadRequest(new { message = $"The {Models.ClubPositions.GetDisplayName(m.Position)} position in {Models.Clubs.GetDisplayName(m.ClubType)} is already taken by another user." });
        }

        // Remove existing memberships
        _context.ClubMemberships.RemoveRange(user.ClubMemberships);

        // Add new memberships
        foreach (var m in dto.Memberships)
        {
            _context.ClubMemberships.Add(new Models.ClubMembership
            {
                UserId = userId,
                ClubType = m.ClubType,
                Position = m.Position,
                JoinedAt = DateTime.UtcNow,
                IsActive = true
            });
        }

        // Update user role
        user.Role = dto.Memberships.Count > 0 ? UserRoles.ClubMember : UserRoles.NormalStudent;

        await _context.SaveChangesAsync();

        // Reload memberships
        await _context.Entry(user).Collection(u => u.ClubMemberships).LoadAsync();

        return Ok(new
        {
            message = "User memberships updated successfully",
            memberships = user.ClubMemberships.Select(m => new ClubMembershipDto
            {
                Id = m.Id,
                UserId = m.UserId,
                ClubType = m.ClubType,
                ClubDisplayName = Models.Clubs.GetDisplayName(m.ClubType),
                Position = m.Position,
                PositionDisplayName = Models.ClubPositions.GetDisplayName(m.Position),
                JoinedAt = m.JoinedAt,
                IsActive = m.IsActive
            }).ToList()
        });
    }

    // ============ SYSTEM SETTINGS ============

    /// <summary>
    /// Get all system settings
    /// </summary>
    [HttpGet("settings")]
    public async Task<IActionResult> GetSystemSettings()
    {
        var settings = await _context.SystemSettings.ToListAsync();
        
        var result = new SystemSettingsDto();
        
        foreach (var setting in settings)
        {
            switch (setting.SettingKey)
            {
                // General
                case "siteName": result.SiteName = setting.SettingValue; break;
                case "siteDescription": result.SiteDescription = setting.SettingValue; break;
                case "contactEmail": result.ContactEmail = setting.SettingValue; break;
                case "timezone": result.Timezone = setting.SettingValue; break;
                case "language": result.Language = setting.SettingValue; break;
                // Notifications
                case "emailNotifications": result.EmailNotifications = setting.SettingValue == "true"; break;
                case "pushNotifications": result.PushNotifications = setting.SettingValue == "true"; break;
                case "weeklyReports": result.WeeklyReports = setting.SettingValue == "true"; break;
                case "securityAlerts": result.SecurityAlerts = setting.SettingValue == "true"; break;
                // Security
                case "twoFactorAuth": result.TwoFactorAuth = setting.SettingValue == "true"; break;
                case "sessionTimeout": result.SessionTimeout = setting.SettingValue; break;
                case "passwordExpiry": result.PasswordExpiry = setting.SettingValue; break;
                // Appearance
                case "theme": result.Theme = setting.SettingValue; break;
                case "compactMode": result.CompactMode = setting.SettingValue == "true"; break;
                case "animationsEnabled": result.AnimationsEnabled = setting.SettingValue == "true"; break;
                // System
                case "maintenanceMode": result.MaintenanceMode = setting.SettingValue == "true"; break;
                case "debugMode": result.DebugMode = setting.SettingValue == "true"; break;
                case "cacheEnabled": result.CacheEnabled = setting.SettingValue == "true"; break;
                case "useDefaultHeroImage": result.UseDefaultHeroImage = setting.SettingValue == "true"; break;
                case "defaultHeroImageUrl": result.DefaultHeroImageUrl = setting.SettingValue; break;
            }
        }
        
        return Ok(result);
    }

    /// <summary>
    /// Update system settings
    /// </summary>
    [HttpPut("settings")]
    [Authorize(Roles = "superadmin")]
    public async Task<IActionResult> UpdateSystemSettings([FromBody] UpdateSystemSettingsDto dto)
    {
        var settingsToUpdate = new Dictionary<string, (string Value, string Category)>();
        
        // General
        if (dto.SiteName != null) settingsToUpdate["siteName"] = (dto.SiteName, "general");
        if (dto.SiteDescription != null) settingsToUpdate["siteDescription"] = (dto.SiteDescription, "general");
        if (dto.ContactEmail != null) settingsToUpdate["contactEmail"] = (dto.ContactEmail, "general");
        if (dto.Timezone != null) settingsToUpdate["timezone"] = (dto.Timezone, "general");
        if (dto.Language != null) settingsToUpdate["language"] = (dto.Language, "general");
        
        // Notifications
        if (dto.EmailNotifications.HasValue) settingsToUpdate["emailNotifications"] = (dto.EmailNotifications.Value.ToString().ToLower(), "notifications");
        if (dto.PushNotifications.HasValue) settingsToUpdate["pushNotifications"] = (dto.PushNotifications.Value.ToString().ToLower(), "notifications");
        if (dto.WeeklyReports.HasValue) settingsToUpdate["weeklyReports"] = (dto.WeeklyReports.Value.ToString().ToLower(), "notifications");
        if (dto.SecurityAlerts.HasValue) settingsToUpdate["securityAlerts"] = (dto.SecurityAlerts.Value.ToString().ToLower(), "notifications");
        
        // Security
        if (dto.TwoFactorAuth.HasValue) settingsToUpdate["twoFactorAuth"] = (dto.TwoFactorAuth.Value.ToString().ToLower(), "security");
        if (dto.SessionTimeout != null) settingsToUpdate["sessionTimeout"] = (dto.SessionTimeout, "security");
        if (dto.PasswordExpiry != null) settingsToUpdate["passwordExpiry"] = (dto.PasswordExpiry, "security");
        
        // Appearance
        if (dto.Theme != null) settingsToUpdate["theme"] = (dto.Theme, "appearance");
        if (dto.CompactMode.HasValue) settingsToUpdate["compactMode"] = (dto.CompactMode.Value.ToString().ToLower(), "appearance");
        if (dto.AnimationsEnabled.HasValue) settingsToUpdate["animationsEnabled"] = (dto.AnimationsEnabled.Value.ToString().ToLower(), "appearance");
        
        // System
        if (dto.MaintenanceMode.HasValue) settingsToUpdate["maintenanceMode"] = (dto.MaintenanceMode.Value.ToString().ToLower(), "system");
        if (dto.DebugMode.HasValue) settingsToUpdate["debugMode"] = (dto.DebugMode.Value.ToString().ToLower(), "system");
        if (dto.CacheEnabled.HasValue) settingsToUpdate["cacheEnabled"] = (dto.CacheEnabled.Value.ToString().ToLower(), "system");
        if (dto.UseDefaultHeroImage.HasValue) settingsToUpdate["useDefaultHeroImage"] = (dto.UseDefaultHeroImage.Value.ToString().ToLower(), "system");
        if (dto.DefaultHeroImageUrl != null) settingsToUpdate["defaultHeroImageUrl"] = (dto.DefaultHeroImageUrl, "system");
        
        foreach (var (key, (value, category)) in settingsToUpdate)
        {
            var existing = await _context.SystemSettings.FirstOrDefaultAsync(s => s.SettingKey == key);
            if (existing != null)
            {
                existing.SettingValue = value;
                existing.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                _context.SystemSettings.Add(new SystemSettings
                {
                    SettingKey = key,
                    SettingValue = value,
                    Category = category,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }
        
        await _context.SaveChangesAsync();
        
        _logger.LogInformation("Admin {AdminId} updated system settings", GetAdminId());
        
        return Ok(new { message = "Settings updated successfully" });
    }

    /// <summary>
    /// Reset system settings to defaults
    /// </summary>
    [HttpPost("settings/reset")]
    [Authorize(Roles = "superadmin")]
    public async Task<IActionResult> ResetSystemSettings()
    {
        var defaultSettings = new Dictionary<string, (string Value, string Category)>
        {
            // General
            ["siteName"] = ("UniVerse", "general"),
            ["siteDescription"] = ("University Management System", "general"),
            ["contactEmail"] = ("admin@universe.edu", "general"),
            ["timezone"] = ("UTC", "general"),
            ["language"] = ("en", "general"),
            // Notifications
            ["emailNotifications"] = ("true", "notifications"),
            ["pushNotifications"] = ("true", "notifications"),
            ["weeklyReports"] = ("true", "notifications"),
            ["securityAlerts"] = ("true", "notifications"),
            // Security
            ["twoFactorAuth"] = ("false", "security"),
            ["sessionTimeout"] = ("30", "security"),
            ["passwordExpiry"] = ("90", "security"),
            // Appearance
            ["theme"] = ("dark", "appearance"),
            ["compactMode"] = ("false", "appearance"),
            ["animationsEnabled"] = ("true", "appearance"),
            // System
            ["maintenanceMode"] = ("false", "system"),
            ["debugMode"] = ("false", "system"),
            ["cacheEnabled"] = ("true", "system"),
            ["useDefaultHeroImage"] = ("false", "system"),
            ["defaultHeroImageUrl"] = ("/images/hero-campus.jpg", "system")
        };
        
        // Remove all existing settings
        var existingSettings = await _context.SystemSettings.ToListAsync();
        _context.SystemSettings.RemoveRange(existingSettings);
        
        // Add default settings
        foreach (var (key, (value, category)) in defaultSettings)
        {
            _context.SystemSettings.Add(new SystemSettings
            {
                SettingKey = key,
                SettingValue = value,
                Category = category,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }
        
        await _context.SaveChangesAsync();
        
        _logger.LogInformation("Admin {AdminId} reset system settings to defaults", GetAdminId());
        
        return Ok(new { message = "Settings reset to defaults" });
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
