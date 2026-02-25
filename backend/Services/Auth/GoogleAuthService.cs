using Google.Apis.Auth;
using UniVerse.Api.DTOs.Auth;
using UniVerse.Api.Helpers;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace UniVerse.Api.Services.Auth;

public class GoogleAuthService : IGoogleAuthService
{
    private readonly UserRepository _userRepository;
    private readonly AdminRepository _adminRepository;
    private readonly RefreshTokenRepository _refreshTokenRepository;
    private readonly JwtHelper _jwtHelper;
    private readonly ILogger<GoogleAuthService> _logger;
    private readonly AppDbContext _context;
    private readonly string _googleClientId;

    public GoogleAuthService(
        UserRepository userRepository,
        AdminRepository adminRepository,
        RefreshTokenRepository refreshTokenRepository,
        JwtHelper jwtHelper,
        ILogger<GoogleAuthService> logger,
        AppDbContext context,
        IConfiguration configuration)
    {
        _userRepository = userRepository;
        _adminRepository = adminRepository;
        _refreshTokenRepository = refreshTokenRepository;
        _jwtHelper = jwtHelper;
        _logger = logger;
        _context = context;
        _googleClientId = Environment.GetEnvironmentVariable("GOOGLE_CLIENT_ID")
            ?? configuration["Authentication:Google:ClientId"]
            ?? "";
    }

    public async Task<ServiceResult<AuthResponseDto>> AuthenticateWithGoogleAsync(GoogleAuthDto dto)
    {
        try
        {
            // Verify the Google ID token
            var payload = await VerifyGoogleTokenAsync(dto.IdToken);
            if (payload == null)
            {
                return ServiceResult<AuthResponseDto>.Fail("Invalid Google token.");
            }

            var googleId = payload.Subject;
            var email = payload.Email;
            var firstName = payload.GivenName ?? "";
            var lastName = payload.FamilyName ?? "";
            var pictureUrl = payload.Picture;

            var userType = dto.UserType ?? "User";

            // Check if user exists by Google ID or Email
            var existingUser = await FindUserByGoogleIdOrEmailAsync(googleId, email, userType);

            if (existingUser != null)
            {
                return await LoginExistingGoogleUserAsync(existingUser, googleId, pictureUrl, userType);
            }
            else
            {
                return await CreateNewGoogleUserAsync(googleId, email, firstName, lastName, pictureUrl, userType);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError("Google authentication error: {Message}", ex.Message);
            return ServiceResult<AuthResponseDto>.Fail("Google authentication failed. Please try again.");
        }
    }

    private async Task<GoogleJsonWebSignature.Payload?> VerifyGoogleTokenAsync(string idToken)
    {
        try
        {
            var settings = new GoogleJsonWebSignature.ValidationSettings
            {
                Audience = new[] { _googleClientId }
            };

            var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, settings);
            return payload;
        }
        catch (Exception ex)
        {
            _logger.LogError("Failed to verify Google token: {Message}", ex.Message);
            return null;
        }
    }

    private async Task<BaseUser?> FindUserByGoogleIdOrEmailAsync(string googleId, string email, string userType)
    {
        BaseUser? user = null;

        switch (userType)
        {
            case "User":
                user = await _userRepository.GetByEmailAsync(email);
                if (user == null || (user.GoogleId != googleId && user.GoogleId != null))
                {
                    user = await _context.Users.FirstOrDefaultAsync(u => u.GoogleId == googleId);
                }
                break;

            case "Admin":
                user = await _adminRepository.GetByEmailAsync(email);
                if (user == null || (user.GoogleId != googleId && user.GoogleId != null))
                {
                    user = await _context.Admins.FirstOrDefaultAsync(a => a.GoogleId == googleId);
                }
                break;
        }

        return user;
    }

    private async Task<ServiceResult<AuthResponseDto>> LoginExistingGoogleUserAsync(
        BaseUser user, string googleId, string? pictureUrl, string userType)
    {
        // Update Google ID if not set
        if (string.IsNullOrEmpty(user.GoogleId))
        {
            user.GoogleId = googleId;
            user.ProfilePictureUrl = pictureUrl;
            user.EmailVerified = true;
            user.EmailVerifiedAt = DateTime.UtcNow;
            user.UpdatedAt = DateTime.UtcNow;

            if (userType == "User")
                await _userRepository.UpdateAsync((User)user);
            else
                await _adminRepository.UpdateAsync((Admin)user);
        }

        // Check if user can login
        if (!user.IsActive)
        {
            return ServiceResult<AuthResponseDto>.Fail("Account is deactivated. Contact admin.");
        }

        if (!user.CanLogin(userType))
        {
            return ServiceResult<AuthResponseDto>.Fail(user.GetApprovalMessage());
        }

        // Update last login
        user.LastLoginAt = DateTime.UtcNow;

        string role = "";
        string? username = null;

        if (userType == "User")
        {
            var u = (User)user;
            role = u.Role;
            username = u.Username;
            await _userRepository.UpdateAsync(u);
        }
        else
        {
            var a = (Admin)user;
            role = a.Role;
            await _adminRepository.UpdateAsync(a);
        }

        // Generate tokens
        var accessToken = _jwtHelper.GenerateAccessToken(user.Id, user.Email, userType, role);
        var refreshTokenStr = _jwtHelper.GenerateRefreshToken();
        var jti = _jwtHelper.GetJtiFromToken(accessToken);

        await _refreshTokenRepository.CreateAsync(new RefreshToken
        {
            Token = refreshTokenStr,
            JwtId = jti ?? "",
            UserId = user.Id,
            UserType = userType,
            ExpiresAt = _jwtHelper.GetRefreshTokenExpiry()
        });

        return ServiceResult<AuthResponseDto>.Ok(new AuthResponseDto
        {
            AccessToken = accessToken,
            RefreshToken = refreshTokenStr,
            UserType = userType,
            UserId = user.Id,
            Email = user.Email,
            Username = username,
            FirstName = user.FirstName,
            LastName = user.LastName,
            IsFirstLogin = false,
            Role = role
        }, "Login successful with Google.");
    }

    private async Task<ServiceResult<AuthResponseDto>> CreateNewGoogleUserAsync(
        string googleId, string email, string firstName, string lastName, string? pictureUrl, string userType)
    {
        if (userType == "User")
        {
            var user = new User
            {
                Email = email,
                Username = email.Split('@')[0], // Default username from email
                PasswordHash = "", // No password for Google auth
                FirstName = firstName,
                LastName = lastName,
                GoogleId = googleId,
                ProfilePictureUrl = pictureUrl,
                EmailVerified = true,
                EmailVerifiedAt = DateTime.UtcNow,
                ApprovalStatus = "approved",
                IsFirstLogin = false,
                MustChangePassword = false,
                Role = UserRoles.NormalStudent,
                CreatedAt = DateTime.UtcNow
            };
            await _userRepository.CreateAsync(user);

            var accessToken = _jwtHelper.GenerateAccessToken(user.Id, email, "User", user.Role);
            var refreshTokenStr = _jwtHelper.GenerateRefreshToken();
            var jti = _jwtHelper.GetJtiFromToken(accessToken);

            await _refreshTokenRepository.CreateAsync(new RefreshToken
            {
                Token = refreshTokenStr,
                JwtId = jti ?? "",
                UserId = user.Id,
                UserType = "User",
                ExpiresAt = _jwtHelper.GetRefreshTokenExpiry()
            });

            return ServiceResult<AuthResponseDto>.Ok(new AuthResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = refreshTokenStr,
                UserType = "User",
                UserId = user.Id,
                Email = email,
                Username = user.Username,
                FirstName = firstName,
                LastName = lastName,
                IsFirstLogin = false,
                Role = user.Role
            }, "Account created successfully with Google.");
        }
        else
        {
            // Admin accounts via Google need approval
            var admin = new Admin
            {
                Email = email,
                PasswordHash = "",
                FirstName = firstName,
                LastName = lastName,
                GoogleId = googleId,
                ProfilePictureUrl = pictureUrl,
                EmailVerified = true,
                EmailVerifiedAt = DateTime.UtcNow,
                Role = "admin",
                ApprovalStatus = "pending",
                CreatedAt = DateTime.UtcNow
            };
            await _adminRepository.CreateAsync(admin);

            return ServiceResult<AuthResponseDto>.Fail("Account created. Please wait for admin approval.");
        }
    }
}
