using Microsoft.EntityFrameworkCore;
using UniVerse.Api.DTOs.Auth;
using UniVerse.Api.Data;
using UniVerse.Api.Helpers;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services.Email;
using AdminModel = UniVerse.Api.Models.Authentication.Admin;

namespace UniVerse.Api.Services.Auth;

public class AuthService : IAuthService
{
    private readonly UserRepository _userRepo;
    private readonly AdminRepository _adminRepo;
    private readonly RefreshTokenRepository _refreshTokenRepo;
    private readonly LoginLogRepository _loginLogRepo;
    private readonly JwtHelper _jwtHelper;
    private readonly IEmailService _emailService;
    private readonly ILogger<AuthService> _logger;
    private readonly AppDbContext _context;

    public AuthService(
        UserRepository userRepo,
        AdminRepository adminRepo,
        RefreshTokenRepository refreshTokenRepo,
        LoginLogRepository loginLogRepo,
        AppDbContext context,
        JwtHelper jwtHelper,
        IEmailService emailService,
        ILogger<AuthService> logger)
    {
        _userRepo = userRepo;
        _adminRepo = adminRepo;
        _refreshTokenRepo = refreshTokenRepo;
        _loginLogRepo = loginLogRepo;
        _context = context;
        _jwtHelper = jwtHelper;
        _emailService = emailService;
        _logger = logger;
    }

    public async Task<ServiceResult<AuthResponseDto>> LoginAsync(LoginDto dto, string? ipAddress = null, string? userAgent = null)
    {
        BaseUser? baseUser = null;
        string userType = "";
        string role = "";
        string? username = null;
        List<ClubMembershipResponse> clubMemberships = new();
        int? teamId = null;
        string? teamName = null;
        string? teamRole = null;

        var identifier = dto.Identifier.Trim();
        var lookupIdentifier = identifier.Contains('@')
            ? identifier.ToLowerInvariant()
            : identifier;

        // Auto-detect: try User table first, then Admin table.
        // Fetch memberships only after successful password verification to reduce login query cost.
        var user = await _userRepo.GetByEmailOrUsernameAsync(lookupIdentifier);
        if (user != null)
        {
            baseUser = user;
            userType = "User";
            role = user.Role;
            username = user.Username;
        }

        if (user != null)
        {
            var teamMembership = await _context.TeamManagementMemberships
                .Where(m => m.UserId == user.Id && m.IsActive)
                .Join(_context.TeamManagementTeams,
                    m => m.TeamId,
                    t => t.Id,
                    (m, t) => new { m.TeamId, m.Role, TeamName = t.Name })
                .FirstOrDefaultAsync();

            if (teamMembership != null)
            {
                teamId = teamMembership.TeamId;
                teamRole = teamMembership.Role;
                teamName = teamMembership.TeamName;
            }
        }
        else
        {
            var admin = await _adminRepo.GetByEmailAsync(lookupIdentifier);
            if (admin != null)
            {
                baseUser = admin;
                userType = "Admin";
                role = admin.Role;
            }
        }

        if (baseUser == null)
        {
            await LogLogin(0, identifier, dto.UserType, ipAddress, userAgent, false, "User not found");
            return ServiceResult<AuthResponseDto>.Fail("Invalid email/username or password.");
        }

        if (!baseUser.IsActive)
        {
            await LogLogin(baseUser.Id, baseUser.Email, userType, ipAddress, userAgent, false, "Account inactive");
            return ServiceResult<AuthResponseDto>.Fail("Account is deactivated. Contact admin.");
        }

        // Check account lockout - but allow password verification to unlock if correct
        bool lockWasActive = false;
        if (baseUser.AccountLocked)
        {
            if (baseUser.AccountLockedUntil.HasValue && baseUser.AccountLockedUntil > DateTime.UtcNow)
            {
                lockWasActive = true;
                // Don't immediately reject - let password verification decide
            }
            else
            {
                // Lock expired, reset and allow login attempt
                baseUser.AccountLocked = false;
                baseUser.AccountLockedUntil = null;
                baseUser.FailedLoginAttempts = 0;
            }
        }

        // Verify password - if correct, unlock account even if it was locked
        if (!BCrypt.Net.BCrypt.Verify(dto.Password, baseUser.PasswordHash))
        {
            baseUser.FailedLoginAttempts++;
            if (baseUser.FailedLoginAttempts >= 5)
            {
                baseUser.AccountLocked = true;
                baseUser.AccountLockedUntil = DateTime.UtcNow.AddMinutes(30);
            }
            if (userType == "User") await _userRepo.UpdateAsync((User)baseUser);
            else await _adminRepo.UpdateAsync((AdminModel)baseUser);

            await LogLogin(baseUser.Id, baseUser.Email, userType, ipAddress, userAgent, false, "Wrong password");
            
            // If account was already locked, tell user to wait
            if (lockWasActive)
            {
                var minutesRemaining = baseUser.AccountLockedUntil.HasValue 
                    ? (int)Math.Ceiling((baseUser.AccountLockedUntil.Value - DateTime.UtcNow).TotalMinutes)
                    : 30;
                return ServiceResult<AuthResponseDto>.Fail($"Account is locked due to multiple failed attempts. Try again in {minutesRemaining} minutes.");
            }
            
            return ServiceResult<AuthResponseDto>.Fail("Invalid email/username or password.");
        }

        var loginMessage = "Login successful.";

        // Correct password! Reset failed attempts and unlock account
        if (baseUser.FailedLoginAttempts > 0 || baseUser.AccountLocked)
        {
            baseUser.FailedLoginAttempts = 0;
            baseUser.AccountLocked = false;
            baseUser.AccountLockedUntil = null;
            
            if (lockWasActive)
            {
                // Force credential rotation after recovering a locked account.
                baseUser.MustChangePassword = true;
                loginMessage = "Login successful. For security reasons, please change your password and login again.";
                _logger.LogInformation($"Account {baseUser.Email} unlocked with correct password after being locked");
            }
        }

        // Revoke old active refresh tokens to avoid duplicate active sessions for the same account.
        await RevokeActiveRefreshTokensAsync(baseUser.Id, userType);

        // Generate tokens
        var accessToken = _jwtHelper.GenerateAccessToken(baseUser.Id, baseUser.Email, userType, role);
        var refreshTokenStr = _jwtHelper.GenerateRefreshToken();
        var jti = _jwtHelper.GetJtiFromToken(accessToken);

        // Persist refresh token and successful login log in a single SaveChanges call.
        _context.RefreshTokens.Add(new RefreshToken
        {
            Token = refreshTokenStr,
            JwtId = jti ?? "",
            UserId = baseUser.Id,
            UserType = userType,
            ExpiresAt = _jwtHelper.GetRefreshTokenExpiry()
        });

        // Update last login
        baseUser.LastLoginAt = DateTime.UtcNow;
        baseUser.IsFirstLogin = false;

        if (userType == "User")
        {
            baseUser.UpdatedAt = DateTime.UtcNow;
            var memberships = await _context.ClubMemberships
                .Where(m => m.UserId == baseUser.Id && m.IsActive)
                .ToListAsync();

            clubMemberships = memberships
                .Select(m => new ClubMembershipResponse
                {
                    ClubType = m.ClubType,
                    ClubDisplayName = Clubs.GetDisplayName(m.ClubType),
                    Position = m.Position,
                    PositionDisplayName = ClubPositions.GetDisplayName(m.Position),
                    IsLeadership = ClubPositions.IsLeadershipPosition(m.Position)
                })
                .ToList();
        }
        else
        {
            baseUser.UpdatedAt = DateTime.UtcNow;
        }

        _context.LoginLogs.Add(new LoginLog
        {
            UserId = baseUser.Id,
            Email = baseUser.Email,
            UserType = userType,
            IpAddress = ipAddress ?? "",
            UserAgent = userAgent ?? "",
            DeviceInfo = userAgent ?? "",
            Success = true,
            FailureReason = null
        });

        await _context.SaveChangesAsync();

        return ServiceResult<AuthResponseDto>.Ok(new AuthResponseDto
        {
            AccessToken = accessToken,
            RefreshToken = refreshTokenStr,
            UserType = userType,
            UserId = baseUser.Id,
            Email = baseUser.Email,
            Username = username,
            FirstName = baseUser.FirstName,
            LastName = baseUser.LastName,
            PhoneNumber = userType == "User" ? ((User)baseUser).PhoneNumber : null,
            ProfileImageUrl = userType == "User" ? ((User)baseUser).ProfileImageUrl : null,
            IsFirstLogin = baseUser.MustChangePassword,
            Role = role,
            ClubMemberships = clubMemberships,
            TeamId = teamId,
            TeamRole = teamRole,
            TeamName = teamName
        }, loginMessage);
    }

    private async Task RevokeActiveRefreshTokensAsync(int userId, string userType)
    {
        var activeTokens = await _context.RefreshTokens
            .Where(rt => rt.UserId == userId
                && rt.UserType == userType
                && !rt.IsRevoked
                && !rt.IsUsed
                && rt.ExpiresAt > DateTime.UtcNow)
            .ToListAsync();

        if (activeTokens.Count == 0)
        {
            return;
        }

        var now = DateTime.UtcNow;
        foreach (var token in activeTokens)
        {
            token.IsRevoked = true;
            token.RevokedAt = now;
        }

        await _context.SaveChangesAsync();
    }

    public async Task<ServiceResult<AuthResponseDto>> RegisterAsync(RegisterDto dto)
    {
        dto.Email = dto.Email.Trim().ToLowerInvariant();
        dto.Username = dto.Username.Trim();

        // Validate role
        if (!UserRoles.IsValidRole(dto.Role))
            return ServiceResult<AuthResponseDto>.Fail($"Invalid role. Must be one of: {string.Join(", ", UserRoles.AllRoles)}");

        // Check if email exists in either User or Admin table
        if (await _userRepo.EmailExistsGloballyAsync(dto.Email))
            return ServiceResult<AuthResponseDto>.Fail("An account with this email already exists in the system.");

        if (await _userRepo.UsernameExistsAsync(dto.Username))
            return ServiceResult<AuthResponseDto>.Fail("This username is already taken.");

        var passwordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);

        var user = new User
        {
            Email = dto.Email,
            Username = dto.Username,
            PasswordHash = passwordHash,
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            Role = dto.Role,
            Department = dto.Department,
            PhoneNumber = dto.PhoneNumber,
            ApprovalStatus = "approved",
            EmailVerified = false,
            MustChangePassword = false
        };

        await _userRepo.CreateAsync(user);

        // Generate tokens
        var accessToken = _jwtHelper.GenerateAccessToken(user.Id, user.Email, "User", user.Role);
        var refreshTokenStr = _jwtHelper.GenerateRefreshToken();
        var jti = _jwtHelper.GetJtiFromToken(accessToken);

        await _refreshTokenRepo.CreateAsync(new RefreshToken
        {
            Token = refreshTokenStr,
            JwtId = jti ?? "",
            UserId = user.Id,
            UserType = "User",
            ExpiresAt = _jwtHelper.GetRefreshTokenExpiry()
        });

        await _emailService.SendWelcomeEmailAsync(user.Email, user.FirstName);

        return ServiceResult<AuthResponseDto>.Ok(new AuthResponseDto
        {
            AccessToken = accessToken,
            RefreshToken = refreshTokenStr,
            UserType = "User",
            UserId = user.Id,
            Email = user.Email,
            Username = user.Username,
            FirstName = user.FirstName,
            LastName = user.LastName,
            PhoneNumber = user.PhoneNumber,
            IsFirstLogin = false,
            Role = user.Role
        });
    }

    public async Task<ServiceResult<AuthResponseDto>> RefreshTokenAsync(string refreshToken)
    {
        var storedToken = await _refreshTokenRepo.GetByTokenAsync(refreshToken);
        if (storedToken == null || storedToken.IsUsed || storedToken.IsRevoked || storedToken.ExpiresAt < DateTime.UtcNow)
            return ServiceResult<AuthResponseDto>.Fail("Invalid or expired refresh token.");

        // Mark as used
        storedToken.IsUsed = true;
        await _refreshTokenRepo.UpdateAsync(storedToken);

        // Get user
        BaseUser? baseUser = null;
        string role = "";
        string? username = null;

        if (storedToken.UserType == "User")
        {
            var user = await _userRepo.GetByIdAsync(storedToken.UserId);
            baseUser = user;
            role = user?.Role ?? "";
            username = user?.Username;
        }
        else if (storedToken.UserType == "Admin")
        {
            var admin = await _adminRepo.GetByIdAsync(storedToken.UserId);
            baseUser = admin;
            role = admin?.Role ?? "admin";
        }

        if (baseUser == null)
            return ServiceResult<AuthResponseDto>.Fail("User not found.");

        var newAccessToken = _jwtHelper.GenerateAccessToken(baseUser.Id, baseUser.Email, storedToken.UserType, role);
        var newRefreshToken = _jwtHelper.GenerateRefreshToken();
        var jti = _jwtHelper.GetJtiFromToken(newAccessToken);

        await _refreshTokenRepo.CreateAsync(new RefreshToken
        {
            Token = newRefreshToken,
            JwtId = jti ?? "",
            UserId = baseUser.Id,
            UserType = storedToken.UserType,
            ExpiresAt = _jwtHelper.GetRefreshTokenExpiry()
        });

        return ServiceResult<AuthResponseDto>.Ok(new AuthResponseDto
        {
            AccessToken = newAccessToken,
            RefreshToken = newRefreshToken,
            UserType = storedToken.UserType,
            UserId = baseUser.Id,
            Email = baseUser.Email,
            Username = username,
            FirstName = baseUser.FirstName,
            LastName = baseUser.LastName,
            PhoneNumber = storedToken.UserType == "User" ? ((User)baseUser).PhoneNumber : null,
            IsFirstLogin = baseUser.MustChangePassword,
            Role = role,
            TeamId = storedToken.UserType == "User"
                ? await _context.TeamManagementMemberships.Where(m => m.UserId == baseUser.Id && m.IsActive).Select(m => (int?)m.TeamId).FirstOrDefaultAsync()
                : null,
            TeamRole = storedToken.UserType == "User"
                ? await _context.TeamManagementMemberships.Where(m => m.UserId == baseUser.Id && m.IsActive).Select(m => m.Role).FirstOrDefaultAsync()
                : null,
            TeamName = storedToken.UserType == "User"
                ? await _context.TeamManagementMemberships
                    .Where(m => m.UserId == baseUser.Id && m.IsActive)
                    .Join(_context.TeamManagementTeams, m => m.TeamId, t => t.Id, (m, t) => t.Name)
                    .FirstOrDefaultAsync()
                : null
        });
    }

    public async Task<bool> RevokeTokenAsync(string refreshToken)
    {
        var storedToken = await _refreshTokenRepo.GetByTokenAsync(refreshToken);
        if (storedToken == null) return false;

        storedToken.IsRevoked = true;
        await _refreshTokenRepo.UpdateAsync(storedToken);

        await _refreshTokenRepo.RevokeAllUserTokensAsync(storedToken.UserId, storedToken.UserType);
        return true;
    }

    public async Task<ServiceResult> ChangePasswordAsync(int userId, string userType, ChangePasswordDto dto)
    {
        BaseUser? baseUser = userType switch
        {
            "User" => await _userRepo.GetByIdAsync(userId),
            "Admin" => await _adminRepo.GetByIdAsync(userId),
            _ => null
        };

        if (baseUser == null)
            return ServiceResult.Fail("User not found.");

        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, baseUser.PasswordHash))
            return ServiceResult.Fail("Current password is incorrect.");

        baseUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        baseUser.MustChangePassword = false;
        baseUser.UpdatedAt = DateTime.UtcNow;

        if (userType == "User")
            await _userRepo.UpdateAsync((User)baseUser);
        else
            await _adminRepo.UpdateAsync((AdminModel)baseUser);

        return ServiceResult.Ok("Password changed successfully.");
    }

    public async Task<ServiceResult> RequestPasswordChangeOtpAsync(int userId, string userType)
    {
        var baseUser = await GetBaseUserAsync(userId, userType);
        if (baseUser == null)
            return ServiceResult.Fail("User not found.");

        var otpCode = new Random().Next(100000, 999999).ToString();
        const string purpose = "profile-password-change";

        var existingOtps = _context.EmailOTPs
            .Where(o => o.Email == baseUser.Email && o.Purpose == purpose)
            .ToList();
        _context.EmailOTPs.RemoveRange(existingOtps);

        _context.EmailOTPs.Add(new EmailOTP
        {
            Email = baseUser.Email,
            OtpCode = otpCode,
            Purpose = purpose,
            ExpiresAt = DateTime.UtcNow.AddMinutes(10),
            CreatedAt = DateTime.UtcNow
        });
        await _context.SaveChangesAsync();

        try
        {
            await _emailService.SendPasswordResetOTPAsync(baseUser.Email, otpCode, baseUser.FirstName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send profile password change OTP to {Email}", baseUser.Email);
        }

        return ServiceResult.Ok("Verification code sent to your email.");
    }

    public async Task<ServiceResult> VerifyPasswordChangeOtpAsync(int userId, string userType, string otpCode)
    {
        var baseUser = await GetBaseUserAsync(userId, userType);
        if (baseUser == null)
            return ServiceResult.Fail("User not found.");

        var sanitizedOtpCode = otpCode.Trim();

        const string purpose = "profile-password-change";
        var otp = _context.EmailOTPs
            .Where(o => o.Email == baseUser.Email && o.OtpCode == sanitizedOtpCode && o.Purpose == purpose && !o.IsVerified)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefault();

        if (otp == null)
            return ServiceResult.Fail("Invalid verification code.");

        if (otp.IsExpired())
            return ServiceResult.Fail("Verification code has expired. Please request a new one.");

        if (otp.Attempts >= otp.MaxAttempts)
            return ServiceResult.Fail("Too many attempts. Please request a new verification code.");

        otp.Attempts++;
        otp.IsVerified = true;
        otp.VerifiedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return ServiceResult.Ok("Verification code verified successfully.");
    }

    public async Task<ServiceResult> ChangePasswordWithOtpAsync(int userId, string userType, ChangePasswordWithOtpDto dto)
    {
        var baseUser = await GetBaseUserAsync(userId, userType);
        if (baseUser == null)
            return ServiceResult.Fail("User not found.");

        var sanitizedOtpCode = dto.OtpCode.Trim();

        const string purpose = "profile-password-change";
        var otp = _context.EmailOTPs
            .Where(o => o.Email == baseUser.Email && o.OtpCode == sanitizedOtpCode && o.Purpose == purpose && o.IsVerified)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefault();

        if (otp == null)
            return ServiceResult.Fail("Please verify OTP before changing password.");

        if (otp.IsExpired())
            return ServiceResult.Fail("Verification code has expired. Please request a new one.");

        baseUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        baseUser.MustChangePassword = false;
        baseUser.UpdatedAt = DateTime.UtcNow;

        if (userType == "User")
            await _userRepo.UpdateAsync((User)baseUser);
        else
            await _adminRepo.UpdateAsync((AdminModel)baseUser);

        // Consume this OTP so it cannot be reused after password update.
        _context.EmailOTPs.Remove(otp);
        await _context.SaveChangesAsync();

        try
        {
            await _emailService.SendPasswordChangedNotificationAsync(baseUser.Email, baseUser.FirstName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send password changed notification to {Email}", baseUser.Email);
        }

        return ServiceResult.Ok("Password changed successfully.");
    }

    public async Task<ServiceResult> ForgotPasswordAsync(string email)
    {
        email = email.Trim().ToLowerInvariant();

        BaseUser? baseUser = null;

        var user = await _userRepo.GetByEmailAsync(email);
        if (user != null) { baseUser = user; }
        else
        {
            var admin = await _adminRepo.GetByEmailAsync(email);
            if (admin != null) { baseUser = admin; }
        }

        // Always return success message to prevent email enumeration
        if (baseUser == null)
            return ServiceResult.Ok("If the email exists, a reset code has been sent.");

        var otp = new Random().Next(100000, 999999).ToString();
        const string purpose = "password_reset";

        var existingOtps = _context.EmailOTPs
            .Where(o => o.Email == email && o.Purpose == purpose && !o.IsVerified)
            .ToList();
        _context.EmailOTPs.RemoveRange(existingOtps);

        _context.EmailOTPs.Add(new EmailOTP
        {
            Email = email,
            OtpCode = otp,
            Purpose = purpose,
            ExpiresAt = DateTime.UtcNow.AddMinutes(10),
            CreatedAt = DateTime.UtcNow
        });
        await _context.SaveChangesAsync();

        _logger.LogInformation("Password reset OTP generated for {Email}", email);
        
        try
        {
            await _emailService.SendPasswordResetOTPAsync(email, otp, baseUser.FirstName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send password reset OTP to {Email}", email);
        }

        return ServiceResult.Ok("If the email exists, a reset code has been sent.");
    }

    public async Task<ServiceResult> VerifyResetOtpAsync(string email, string otpCode)
    {
        email = email.Trim().ToLowerInvariant();

        const string purpose = "password_reset";

        var otp = _context.EmailOTPs
            .Where(o => o.Email == email && o.OtpCode == otpCode && o.Purpose == purpose && !o.IsVerified)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefault();

        if (otp == null)
            return ServiceResult.Fail("Invalid verification code.");

        if (otp.IsExpired())
            return ServiceResult.Fail("Verification code has expired. Please request a new one.");

        if (otp.Attempts >= otp.MaxAttempts)
            return ServiceResult.Fail("Too many attempts. Please request a new verification code.");

        otp.Attempts++;
        await _context.SaveChangesAsync();

        return ServiceResult.Ok("OTP verified successfully.");
    }

    public async Task<ServiceResult> ResetPasswordAsync(ResetPasswordDto dto)
    {
        dto.Email = dto.Email.Trim().ToLowerInvariant();

        // Find user by email
        BaseUser? baseUser = null;
        string userType = "";

        var user = await _userRepo.GetByEmailAsync(dto.Email);
        if (user != null) { baseUser = user; userType = "User"; }
        else
        {
            var admin = await _adminRepo.GetByEmailAsync(dto.Email);
            if (admin != null) { baseUser = admin; userType = "Admin"; }
        }

        if (baseUser == null)
            return ServiceResult.Fail("Invalid reset request.");

        const string purpose = "password_reset";
        var otp = _context.EmailOTPs
            .Where(o => o.Email == dto.Email && o.OtpCode == dto.OtpCode && o.Purpose == purpose && !o.IsVerified)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefault();

        if (otp == null)
            return ServiceResult.Fail("Invalid reset request.");

        if (otp.IsExpired())
            return ServiceResult.Fail("Verification code has expired. Please request a new one.");

        if (otp.Attempts >= otp.MaxAttempts)
            return ServiceResult.Fail("Too many attempts. Please request a new verification code.");

        baseUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        baseUser.MustChangePassword = false;
        baseUser.UpdatedAt = DateTime.UtcNow;

        if (userType == "User")
            await _userRepo.UpdateAsync((User)baseUser);
        else
            await _adminRepo.UpdateAsync((AdminModel)baseUser);

        otp.IsVerified = true;
        otp.VerifiedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        // Revoke all tokens for security
        await _refreshTokenRepo.RevokeAllUserTokensAsync(baseUser.Id, userType);

        try
        {
            await _emailService.SendPasswordChangedNotificationAsync(baseUser.Email, baseUser.FirstName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send password changed notification to {Email}", baseUser.Email);
        }

        return ServiceResult.Ok("Password reset successfully. Please log in with your new password.");
    }

    public async Task<ServiceResult> VerifyEmailAsync(string token)
    {
        // Find user with matching verification token
        var user = await _userRepo.GetByEmailVerificationTokenAsync(token);
        if (user == null)
            return ServiceResult.Fail("Invalid or expired verification token.");

        if (user.EmailVerificationTokenExpiry.HasValue && user.EmailVerificationTokenExpiry < DateTime.UtcNow)
            return ServiceResult.Fail("Verification token has expired. Please request a new one.");

        user.EmailVerified = true;
        user.EmailVerificationToken = null;
        user.EmailVerificationTokenExpiry = null;
        user.UpdatedAt = DateTime.UtcNow;

        await _userRepo.UpdateAsync(user);

        return ServiceResult.Ok("Email verified successfully.");
    }

    public async Task<ServiceResult> ResendVerificationEmailAsync(string email)
    {
        email = email.Trim().ToLowerInvariant();

        var user = await _userRepo.GetByEmailAsync(email);
        if (user == null)
            return ServiceResult.Ok("If the email exists, a verification email has been sent.");

        if (user.EmailVerified)
            return ServiceResult.Fail("Email is already verified.");

        var token = Guid.NewGuid().ToString("N");
        user.EmailVerificationToken = token;
        user.EmailVerificationTokenExpiry = DateTime.UtcNow.AddHours(24);
        user.UpdatedAt = DateTime.UtcNow;

        await _userRepo.UpdateAsync(user);

        try
        {
            await _emailService.SendVerificationEmailAsync(email, token);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send verification email to {Email}", email);
        }

        return ServiceResult.Ok("Verification email sent.");
    }

    private async Task LogLogin(int userId, string email, string userType, string? ip, string? ua, bool success, string? reason)
    {
        await _loginLogRepo.CreateAsync(new LoginLog
        {
            UserId = userId,
            Email = email,
            UserType = userType,
            IpAddress = ip ?? "",
            UserAgent = ua ?? "",
            DeviceInfo = ua ?? "",
            Success = success,
            FailureReason = reason
        });
    }

    private async Task<BaseUser?> GetBaseUserAsync(int userId, string userType)
    {
        return userType switch
        {
            "User" => await _userRepo.GetByIdAsync(userId),
            "Admin" => await _adminRepo.GetByIdAsync(userId),
            _ => null
        };
    }
}
