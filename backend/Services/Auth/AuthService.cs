using UniVerse.Api.DTOs.Auth;
using UniVerse.Api.Helpers;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services.Email;
using AdminModel = UniVerse.Api.Models.Authentication.Admin;

namespace UniVerse.Api.Services.Auth;

public class AuthService : IAuthService
{
    private readonly StudentRepository _studentRepo;
    private readonly AdminRepository _adminRepo;
    private readonly FacultyRepository _facultyRepo;
    private readonly RefreshTokenRepository _refreshTokenRepo;
    private readonly LoginLogRepository _loginLogRepo;
    private readonly JwtHelper _jwtHelper;
    private readonly IEmailService _emailService;

    public AuthService(
        StudentRepository studentRepo,
        AdminRepository adminRepo,
        FacultyRepository facultyRepo,
        RefreshTokenRepository refreshTokenRepo,
        LoginLogRepository loginLogRepo,
        JwtHelper jwtHelper,
        IEmailService emailService)
    {
        _studentRepo = studentRepo;
        _adminRepo = adminRepo;
        _facultyRepo = facultyRepo;
        _refreshTokenRepo = refreshTokenRepo;
        _loginLogRepo = loginLogRepo;
        _jwtHelper = jwtHelper;
        _emailService = emailService;
    }

    public async Task<ServiceResult<AuthResponseDto>> LoginAsync(LoginDto dto, string? ipAddress = null, string? userAgent = null)
    {
        BaseUser? user = null;
        string userType = dto.UserType;
        string role = "Student";
        IEnumerable<string>? clubRoles = null;

        // Determine if the identifier is an email or username
        var identifier = dto.Email.Trim();
        var isEmail = identifier.Contains('@');

        switch (dto.UserType)
        {
            case "Student":
                var student = isEmail
                    ? await _studentRepo.GetByEmailAsync(identifier)
                    : await _studentRepo.GetByUsernameAsync(identifier);
                if (student != null)
                {
                    user = student;
                    role = "Student";
                    // Build club roles: "ClubName:position"
                    clubRoles = student.StudentClubs?.Select(sc => $"{sc.Club.Name}:{sc.Position}");
                }
                break;
            case "Faculty":
                var faculty = await _facultyRepo.GetByEmailAsync(identifier);
                if (faculty != null)
                {
                    user = faculty;
                    role = "Faculty";
                }
                break;
            case "Admin":
                var admin = await _adminRepo.GetByEmailAsync(identifier);
                if (admin != null)
                {
                    user = admin;
                    role = admin.Role; // "admin" or "superadmin"
                }
                break;
        }

        if (user == null)
        {
            await LogLogin(0, dto.UserType, ipAddress, userAgent, false, "User not found");
            return ServiceResult<AuthResponseDto>.Fail("Invalid email or password.");
        }

        if (!user.IsActive)
        {
            await LogLogin(user.Id, userType, ipAddress, userAgent, false, "Account inactive");
            return ServiceResult<AuthResponseDto>.Fail("Account is deactivated. Contact admin.");
        }

        if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
        {
            await LogLogin(user.Id, userType, ipAddress, userAgent, false, "Wrong password");
            return ServiceResult<AuthResponseDto>.Fail("Invalid email or password.");
        }

        // Generate tokens
        var accessToken = _jwtHelper.GenerateAccessToken(user.Id, user.Email, userType, role, clubRoles);
        var refreshTokenStr = _jwtHelper.GenerateRefreshToken();
        var jti = _jwtHelper.GetJtiFromToken(accessToken);

        // Persist refresh token
        await _refreshTokenRepo.CreateAsync(new RefreshToken
        {
            Token = refreshTokenStr,
            JwtId = jti ?? "",
            UserId = user.Id,
            UserType = userType,
            ExpiryDate = _jwtHelper.GetRefreshTokenExpiry()
        });

        // Update last login
        user.LastLoginAt = DateTime.UtcNow;
        user.IsFirstLogin = false;

        switch (userType)
        {
            case "Student": await _studentRepo.UpdateAsync((Student)user); break;
            case "Faculty": await _facultyRepo.UpdateAsync((Faculty)user); break;
            case "Admin": await _adminRepo.UpdateAsync((AdminModel)user); break;
        }

        await LogLogin(user.Id, userType, ipAddress, userAgent, true, null);

        return ServiceResult<AuthResponseDto>.Ok(new AuthResponseDto
        {
            AccessToken = accessToken,
            RefreshToken = refreshTokenStr,
            UserType = userType,
            UserId = user.Id,
            Email = user.Email,
            FirstName = user.FirstName,
            LastName = user.LastName,
            IsFirstLogin = user.MustChangePassword,
            Role = role,
            ClubRoles = clubRoles?.ToList() ?? new List<string>()
        });
    }

    public async Task<ServiceResult<AuthResponseDto>> RegisterAsync(RegisterDto dto)
    {
        // Only students can self-register
        if (dto.UserType != "Student")
            return ServiceResult<AuthResponseDto>.Fail("Only students can self-register.");

        if (await _studentRepo.EmailExistsAsync(dto.Email))
            return ServiceResult<AuthResponseDto>.Fail("An account with this email already exists.");

        var username = GenerateUsername(dto.FirstName, dto.LastName);
        var studentId = await GenerateStudentId();
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);

        var student = new Student
        {
            Email = dto.Email,
            PasswordHash = passwordHash,
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            Username = username,
            StudentId = studentId,
            DepartmentId = dto.DepartmentId ?? 1,
            ApprovalStatus = "approved",
            EmailVerified = false,
            MustChangePassword = false
        };

        await _studentRepo.CreateAsync(student);

        // Generate tokens
        var accessToken = _jwtHelper.GenerateAccessToken(student.Id, student.Email, "Student", "Student");
        var refreshTokenStr = _jwtHelper.GenerateRefreshToken();
        var jti = _jwtHelper.GetJtiFromToken(accessToken);

        await _refreshTokenRepo.CreateAsync(new RefreshToken
        {
            Token = refreshTokenStr,
            JwtId = jti ?? "",
            UserId = student.Id,
            UserType = "Student",
            ExpiryDate = _jwtHelper.GetRefreshTokenExpiry()
        });

        await _emailService.SendWelcomeEmailAsync(student.Email, student.FirstName);

        return ServiceResult<AuthResponseDto>.Ok(new AuthResponseDto
        {
            AccessToken = accessToken,
            RefreshToken = refreshTokenStr,
            UserType = "Student",
            UserId = student.Id,
            Email = student.Email,
            FirstName = student.FirstName,
            LastName = student.LastName,
            IsFirstLogin = false,
            Role = "Student",
            ClubRoles = new List<string>()
        });
    }

    public async Task<ServiceResult<AuthResponseDto>> RefreshTokenAsync(string refreshToken)
    {
        var storedToken = await _refreshTokenRepo.GetByTokenAsync(refreshToken);
        if (storedToken == null || storedToken.IsUsed || storedToken.IsRevoked || storedToken.ExpiryDate < DateTime.UtcNow)
            return ServiceResult<AuthResponseDto>.Fail("Invalid or expired refresh token.");

        // Mark as used
        storedToken.IsUsed = true;
        await _refreshTokenRepo.UpdateAsync(storedToken);

        // Get user
        BaseUser? user = null;
        string role = "Student";
        IEnumerable<string>? clubRoles = null;

        switch (storedToken.UserType)
        {
            case "Student":
                var student = await _studentRepo.GetByIdAsync(storedToken.UserId);
                user = student;
                clubRoles = student?.StudentClubs?.Select(sc => $"{sc.Club.Name}:{sc.Position}");
                break;
            case "Faculty":
                user = await _facultyRepo.GetByIdAsync(storedToken.UserId);
                role = "Faculty";
                break;
            case "Admin":
                var admin = await _adminRepo.GetByIdAsync(storedToken.UserId);
                user = admin;
                role = admin?.Role ?? "admin";
                break;
        }

        if (user == null)
            return ServiceResult<AuthResponseDto>.Fail("User not found.");

        var newAccessToken = _jwtHelper.GenerateAccessToken(user.Id, user.Email, storedToken.UserType, role, clubRoles);
        var newRefreshToken = _jwtHelper.GenerateRefreshToken();
        var jti = _jwtHelper.GetJtiFromToken(newAccessToken);

        await _refreshTokenRepo.CreateAsync(new RefreshToken
        {
            Token = newRefreshToken,
            JwtId = jti ?? "",
            UserId = user.Id,
            UserType = storedToken.UserType,
            ExpiryDate = _jwtHelper.GetRefreshTokenExpiry()
        });

        return ServiceResult<AuthResponseDto>.Ok(new AuthResponseDto
        {
            AccessToken = newAccessToken,
            RefreshToken = newRefreshToken,
            UserType = storedToken.UserType,
            UserId = user.Id,
            Email = user.Email,
            FirstName = user.FirstName,
            LastName = user.LastName,
            IsFirstLogin = user.MustChangePassword,
            Role = role,
            ClubRoles = clubRoles?.ToList() ?? new List<string>()
        });
    }

    public async Task<bool> RevokeTokenAsync(string refreshToken)
    {
        var storedToken = await _refreshTokenRepo.GetByTokenAsync(refreshToken);
        if (storedToken == null) return false;

        storedToken.IsRevoked = true;
        await _refreshTokenRepo.UpdateAsync(storedToken);

        // Revoke all tokens for this user
        await _refreshTokenRepo.RevokeAllUserTokensAsync(storedToken.UserId, storedToken.UserType);
        return true;
    }

    public async Task<ServiceResult> ChangePasswordAsync(int userId, string userType, ChangePasswordDto dto)
    {
        BaseUser? user = userType switch
        {
            "Student" => await _studentRepo.GetByIdAsync(userId),
            "Faculty" => await _facultyRepo.GetByIdAsync(userId),
            "Admin" => await _adminRepo.GetByIdAsync(userId),
            _ => null
        };

        if (user == null)
            return ServiceResult.Fail("User not found.");

        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
            return ServiceResult.Fail("Current password is incorrect.");

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        user.MustChangePassword = false;
        user.UpdatedAt = DateTime.UtcNow;

        switch (userType)
        {
            case "Student": await _studentRepo.UpdateAsync((Student)user); break;
            case "Faculty": await _facultyRepo.UpdateAsync((Faculty)user); break;
            case "Admin": await _adminRepo.UpdateAsync((AdminModel)user); break;
        }

        return ServiceResult.Ok("Password changed successfully.");
    }

    public async Task<ServiceResult> ForgotPasswordAsync(string email)
    {
        // Check across all user types
        var student = await _studentRepo.GetByEmailAsync(email);
        if (student != null)
        {
            var otp = Guid.NewGuid().ToString("N")[..8].ToUpper();
            await _emailService.SendPasswordResetEmailAsync(email, otp);
            return ServiceResult.Ok("If the email exists, a reset link has been sent.");
        }

        var faculty = await _facultyRepo.GetByEmailAsync(email);
        if (faculty != null)
        {
            var otp = Guid.NewGuid().ToString("N")[..8].ToUpper();
            await _emailService.SendPasswordResetEmailAsync(email, otp);
        }

        var admin = await _adminRepo.GetByEmailAsync(email);
        if (admin != null)
        {
            var otp = Guid.NewGuid().ToString("N")[..8].ToUpper();
            await _emailService.SendPasswordResetEmailAsync(email, otp);
        }

        // Always return success (don't leak whether email exists)
        return ServiceResult.Ok("If the email exists, a reset link has been sent.");
    }

    public async Task<ServiceResult> ResetPasswordAsync(ResetPasswordDto dto)
    {
        // In a real system, validate the token against EmailOTP table
        // For now, return a placeholder
        return ServiceResult.Fail("Token-based reset not yet configured. Contact admin.");
    }

    public async Task<ServiceResult> VerifyEmailAsync(string token)
    {
        // In a real system, validate token from EmailOTP table
        return ServiceResult.Fail("Email verification not yet configured.");
    }

    // ---- Helpers ----

    private string GenerateUsername(string firstName, string lastName)
    {
        var baseName = $"{firstName.ToLower().Trim()}.{lastName.ToLower().Trim()}";
        baseName = System.Text.RegularExpressions.Regex.Replace(baseName, @"[^a-z.]", "");
        var random = new Random();
        return $"{baseName}{random.Next(100, 999)}";
    }

    private async Task<string> GenerateStudentId()
    {
        var year = DateTime.UtcNow.Year.ToString();
        var count = await _studentRepo.CountAsync() + 1;
        return $"STU{year}{count:D4}";
    }

    private async Task LogLogin(int userId, string userType, string? ip, string? ua, bool success, string? reason)
    {
        await _loginLogRepo.CreateAsync(new LoginLog
        {
            UserId = userId,
            UserType = userType,
            IpAddress = ip,
            UserAgent = ua,
            IsSuccess = success,
            FailureReason = reason
        });
    }
}
