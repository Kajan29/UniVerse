using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.Auth;
using UniVerse.Api.Services.Auth;
using UniVerse.Api.Services.Security;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ISecurityService _securityService;
    private readonly ILoginAttemptTrackingService _loginAttemptTracking;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        IAuthService authService,
        ISecurityService securityService,
        ILoginAttemptTrackingService loginAttemptTracking,
        ILogger<AuthController> logger)
    {
        _authService = authService;
        _securityService = securityService;
        _loginAttemptTracking = loginAttemptTracking;
        _logger = logger;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        // Let model binding fail fast before hitting the auth service.
        if (!ModelState.IsValid) return BadRequest(ModelState);

        // Capture request metadata so the auth service can log and trace login attempts.
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var ua = HttpContext.Request.Headers["User-Agent"].ToString();
        var result = await _authService.LoginAsync(dto, ip, ua);

        if (!result.Success)
            return Unauthorized(new { message = result.Message });

        // Successful logins return an access token immediately and store the refresh token in an HTTP-only cookie.
        SetRefreshTokenCookie(result.Data!.RefreshToken);

        return Ok(new
        {
            message = result.Message,
            data = new
            {
                accessToken = result.Data.AccessToken,
                userType = result.Data.UserType,
                userId = result.Data.UserId,
                email = result.Data.Email,
                username = result.Data.Username,
                firstName = result.Data.FirstName,
                lastName = result.Data.LastName,
                phoneNumber = result.Data.PhoneNumber,
                profileImageUrl = result.Data.ProfileImageUrl,
                isFirstLogin = result.Data.IsFirstLogin,
                role = result.Data.Role,
                clubMemberships = result.Data.ClubMemberships,
                teamId = result.Data.TeamId,
                teamRole = result.Data.TeamRole,
                teamName = result.Data.TeamName
            }
        });
    }

    [HttpPost("enhanced-login")]
    public async Task<IActionResult> EnhancedLogin([FromBody] EnhancedLoginDto dto)
    {
        // Keep request validation at the boundary so downstream auth logic only sees valid payloads.
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var ua = HttpContext.Request.Headers["User-Agent"].ToString();

        // CAPTCHA is triggered from login attempt history for the current IP.
        bool captchaRequired = _loginAttemptTracking.IsCaptchaRequired(ip ?? "unknown");
        int remainingAttempts = _loginAttemptTracking.GetRemainingAttempts(ip ?? "unknown");
        bool accountLocked = false;
        string? lockedMessage = null;

        // If the IP has crossed the threshold, return the challenge instead of calling the auth service.
        if (captchaRequired && dto.Captcha == null)
        {
            var challenge = _securityService.GenerateMathChallengeCapcha();
            return BadRequest(new
            {
                success = false,
                message = "Too many failed login attempts. CAPTCHA verification required.",
                captchaRequired = true,
                attemptsMade = 3 - Math.Max(0, remainingAttempts),
                captchaRequiredAfterAttempts = 2,
                remainingAttemptsBeforeLockout = Math.Max(0, 5 - (3 - Math.Max(0, remainingAttempts))),
                challengeToken = challenge.ChallengeToken,
                challengeImage = challenge.ChallengeImage,
                instruction = "Too many failed login attempts. Please solve the math problem to continue."
            });
        }

        // When the user submits the challenge, verify it before attempting login again.
        if (captchaRequired && dto.Captcha != null)
        {
            if (!_securityService.VerifyCaptcha(dto.Captcha.ChallengeToken, dto.Captcha.Answer))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "CAPTCHA verification failed. Please try again.",
                    captchaRequired = true,
                    errors = new { captcha = "Incorrect answer. Please solve the problem again." }
                });
            }
        }

        // Perform the actual login only after CAPTCHA and request validation succeed.
        var result = await _authService.LoginAsync(new LoginDto
        {
            Identifier = dto.Identifier,
            Password = dto.Password,
            UserType = dto.UserType
        }, ip, ua);

        if (!result.Success)
        {
            // Failed attempts are tracked per IP so lockout and CAPTCHA rules stay consistent.
            _loginAttemptTracking.RecordFailedAttempt(ip ?? "unknown", dto.Identifier);

            // Check if account is locked due to failed attempts
            if (result.Message.Contains("Account is locked"))
            {
                accountLocked = true;
                lockedMessage = result.Message;
            }

            var newRemainingAttempts = _loginAttemptTracking.GetRemainingAttempts(ip ?? "unknown");

            return Unauthorized(new
            {
                success = false,
                message = accountLocked ? lockedMessage : result.Message,
                captchaRequired = newRemainingAttempts <= 0,
                remainingAttemptsBeforeCaptcha = Math.Max(0, newRemainingAttempts),
                accountLocked = accountLocked
            });
        }

        // Successful login clears the failure counter and reissues the refresh cookie.
        _loginAttemptTracking.ClearFailedAttempts(ip ?? "unknown");

        // Store the refresh token in an HTTP-only cookie so the browser cannot read it directly.
        SetRefreshTokenCookie(result.Data!.RefreshToken);

        return Ok(new
        {
            success = true,
            message = result.Message,
            captchaRequired = false,
            data = new
            {
                accessToken = result.Data.AccessToken,
                userType = result.Data.UserType,
                userId = result.Data.UserId,
                email = result.Data.Email,
                username = result.Data.Username,
                firstName = result.Data.FirstName,
                lastName = result.Data.LastName,
                phoneNumber = result.Data.PhoneNumber,
                profileImageUrl = result.Data.ProfileImageUrl,
                isFirstLogin = result.Data.IsFirstLogin,
                role = result.Data.Role,
                clubMemberships = result.Data.ClubMemberships,
                teamId = result.Data.TeamId,
                teamRole = result.Data.TeamRole,
                teamName = result.Data.TeamName
            }
        });
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var result = await _authService.RegisterAsync(dto);

        if (!result.Success)
            return BadRequest(new { message = result.Message });

        SetRefreshTokenCookie(result.Data!.RefreshToken);

        return Ok(new
        {
            message = result.Message,
            data = new
            {
                accessToken = result.Data.AccessToken,
                userType = result.Data.UserType,
                userId = result.Data.UserId,
                email = result.Data.Email,
                username = result.Data.Username,
                firstName = result.Data.FirstName,
                lastName = result.Data.LastName,
                role = result.Data.Role
            }
        });
    }

    [HttpPost("refresh-token")]
    public async Task<IActionResult> RefreshToken()
    {
        // Try HTTP-only cookie first, then request body
        var refreshToken = Request.Cookies["refreshToken"];

        if (string.IsNullOrEmpty(refreshToken))
        {
            // Fallback: read from body for backward compat
            var body = await new StreamReader(Request.Body).ReadToEndAsync();
            if (!string.IsNullOrEmpty(body))
            {
                try
                {
                    var json = System.Text.Json.JsonDocument.Parse(body);
                    refreshToken = json.RootElement.GetProperty("refreshToken").GetString();
                }
                catch { /* Ignore parse errors */ }
            }
        }

        if (string.IsNullOrEmpty(refreshToken))
            return Unauthorized(new { message = "Refresh token is required." });

        var result = await _authService.RefreshTokenAsync(refreshToken);

        if (!result.Success)
            return Unauthorized(new { message = result.Message });

        SetRefreshTokenCookie(result.Data!.RefreshToken);

        return Ok(new
        {
            message = result.Message,
            data = new
            {
                accessToken = result.Data.AccessToken,
                userType = result.Data.UserType,
                userId = result.Data.UserId,
                email = result.Data.Email,
                firstName = result.Data.FirstName,
                lastName = result.Data.LastName,
                teamId = result.Data.TeamId,
                teamRole = result.Data.TeamRole,
                teamName = result.Data.TeamName
            }
        });
    }

    [HttpPost("revoke-token")]
    public async Task<IActionResult> RevokeToken()
    {
        var refreshToken = Request.Cookies["refreshToken"];
        if (string.IsNullOrEmpty(refreshToken))
            return BadRequest(new { message = "Refresh token is required." });

        var result = await _authService.RevokeTokenAsync(refreshToken);
        if (!result)
            return BadRequest(new { message = "Failed to revoke token." });

        Response.Cookies.Delete("refreshToken");
        return Ok(new { message = "Token revoked successfully." });
    }

    [Authorize]
    [HttpPost("logout")]
    public IActionResult Logout()
    {
        Response.Cookies.Delete("refreshToken");
        return Ok(new { message = "Logged out successfully." });
    }

    // ============ PASSWORD MANAGEMENT ============

    [Authorize]
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var userId = GetUserId();
        var userType = GetUserType();
        if (userId == 0 || string.IsNullOrEmpty(userType))
            return Unauthorized(new { message = "Invalid token claims" });

        var result = await _authService.ChangePasswordAsync(userId, userType, dto);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [Authorize]
    [HttpPost("change-password/request-otp")]
    public async Task<IActionResult> RequestPasswordChangeOtp()
    {
        var userId = GetUserId();
        var userType = GetUserType();
        if (userId == 0 || string.IsNullOrEmpty(userType))
            return Unauthorized(new { message = "Invalid token claims" });

        var result = await _authService.RequestPasswordChangeOtpAsync(userId, userType);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [Authorize]
    [HttpPost("change-password/verify-otp")]
    public async Task<IActionResult> VerifyPasswordChangeOtp([FromBody] VerifyPasswordChangeOtpDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var userId = GetUserId();
        var userType = GetUserType();
        if (userId == 0 || string.IsNullOrEmpty(userType))
            return Unauthorized(new { message = "Invalid token claims" });

        var result = await _authService.VerifyPasswordChangeOtpAsync(userId, userType, dto.OtpCode);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [Authorize]
    [HttpPost("change-password/with-otp")]
    public async Task<IActionResult> ChangePasswordWithOtp([FromBody] ChangePasswordWithOtpDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var userId = GetUserId();
        var userType = GetUserType();
        if (userId == 0 || string.IsNullOrEmpty(userType))
            return Unauthorized(new { message = "Invalid token claims" });

        var result = await _authService.ChangePasswordWithOtpAsync(userId, userType, dto);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await _authService.ForgotPasswordAsync(dto.Email);
        return Ok(new { message = result.Message });
    }

    [HttpPost("verify-reset-otp")]
    public async Task<IActionResult> VerifyResetOTP([FromBody] VerifyResetOTPDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var result = await _authService.VerifyResetOtpAsync(dto.Email, dto.OtpCode);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await _authService.ResetPasswordAsync(dto);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    // ============ EMAIL VERIFICATION ============

    [HttpPost("verify-email")]
    public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailRequest request)
    {
        var result = await _authService.VerifyEmailAsync(request.Token);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpPost("resend-verification")]
    public async Task<IActionResult> ResendVerification([FromBody] ResendVerificationDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await _authService.ResendVerificationEmailAsync(dto.Email);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    // ============ SECURITY & VALIDATION ============

    [HttpPost("get-captcha")]
    public IActionResult GetCaptcha([FromServices] ISecurityService securityService)
    {
        var challenge = securityService.GenerateMathChallengeCapcha();
        return Ok(new
        {
            challengeToken = challenge.ChallengeToken,
            challengeImage = challenge.ChallengeImage,
            challengeType = challenge.ChallengeType,
            expiresAt = challenge.ExpiresAt,
            instruction = "Solve the math problem shown in the image above."
        });
    }

    [HttpPost("validate-password")]
    public IActionResult ValidatePassword([FromBody] PasswordValidationRequest request, [FromServices] ISecurityService securityService)
    {
        if (string.IsNullOrEmpty(request.Password))
            return BadRequest(new { message = "Password is required." });

        var validation = securityService.ValidatePassword(request.Password);

        return Ok(new
        {
            isValid = validation.IsValid,
            issues = validation.Issues,
            strengthRating = validation.StrengthRating,
            strengthPercentage = validation.StrengthPercentage,
            message = validation.IsValid 
                ? "Password is strong and secure." 
                : "Password does not meet security requirements. Fix the issues below."
        });
    }

    [HttpPost("validate-email")]
    public IActionResult ValidateEmail([FromBody] EmailValidationRequest request, [FromServices] ISecurityService securityService)
    {
        if (string.IsNullOrEmpty(request.Email))
            return BadRequest(new { message = "Email is required." });

        var validation = securityService.ValidateEmail(request.Email);

        return Ok(new
        {
            isValid = validation.IsValid,
            issue = validation.Issue,
            suggestion = validation.Suggestion
        });
    }

    [HttpPost("login-with-captcha")]
    public async Task<IActionResult> LoginWithCaptcha([FromBody] LoginWithCaptchaDto dto, [FromServices] ISecurityService securityService)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var ua = HttpContext.Request.Headers["User-Agent"].ToString();

        // Check if CAPTCHA is required based on failed attempts
        // In production, track this per IP address
        if (dto.Captcha != null && !securityService.VerifyCaptcha(dto.Captcha.ChallengeToken, dto.Captcha.Answer))
        {
            return BadRequest(new 
            { 
                message = "CAPTCHA verification failed. Please try again.",
                errors = new { captcha = "Incorrect answer. Please solve the problem again." }
            });
        }

        var result = await _authService.LoginAsync(new LoginDto 
        { 
            Identifier = dto.Identifier, 
            Password = dto.Password,
            UserType = dto.UserType 
        }, ip, ua);

        if (!result.Success)
        {
            // Record failed attempt for CAPTCHA/lockout tracking
            if (ip != null)
                _loginAttemptTracking.RecordFailedAttempt(ip, dto.Identifier);

            return Unauthorized(new { message = result.Message });
        }

        // Clear failed attempts on successful login
        if (ip != null)
            _loginAttemptTracking.ClearFailedAttempts(ip);

        SetRefreshTokenCookie(result.Data!.RefreshToken);

        return Ok(new
        {
            message = result.Message,
            data = new
            {
                accessToken = result.Data.AccessToken,
                userType = result.Data.UserType,
                userId = result.Data.UserId,
                email = result.Data.Email,
                username = result.Data.Username,
                firstName = result.Data.FirstName,
                lastName = result.Data.LastName,
                phoneNumber = result.Data.PhoneNumber,
                isFirstLogin = result.Data.IsFirstLogin,
                role = result.Data.Role,
                clubMemberships = result.Data.ClubMemberships
            }
        });
    }

    [HttpPost("register-with-captcha")]
    public async Task<IActionResult> RegisterWithCaptcha([FromBody] RegisterWithCaptchaDto dto, [FromServices] ISecurityService securityService)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        // Validate CAPTCHA
        if (!securityService.VerifyCaptcha(dto.Captcha.ChallengeToken, dto.Captcha.Answer))
        {
            return BadRequest(new
            {
                message = "CAPTCHA verification failed.",
                errors = new { captcha = "Incorrect answer. Please try again." }
            });
        }

        // Validate email
        var emailValidation = securityService.ValidateEmail(dto.Email);
        if (!emailValidation.IsValid)
        {
            return BadRequest(new
            {
                message = "Email validation failed.",
                errors = new { email = emailValidation.Issue, suggestion = emailValidation.Suggestion }
            });
        }

        // Validate password
        var passwordValidation = securityService.ValidatePassword(dto.Password);
        if (!passwordValidation.IsValid)
        {
            return BadRequest(new
            {
                message = "Password does not meet security requirements.",
                errors = new { password = string.Join(" ", passwordValidation.Issues) }
            });
        }

        // Perform registration
        var registerDto = new RegisterDto
        {
            Email = dto.Email,
            Username = dto.Username,
            Password = dto.Password,
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            Role = dto.Role,
            Department = dto.Department,
            PhoneNumber = dto.PhoneNumber
        };

        var result = await _authService.RegisterAsync(registerDto);

        if (!result.Success)
            return BadRequest(new { message = result.Message });

        SetRefreshTokenCookie(result.Data!.RefreshToken);

        return Ok(new
        {
            message = result.Message,
            data = new
            {
                accessToken = result.Data.AccessToken,
                userType = result.Data.UserType,
                userId = result.Data.UserId,
                email = result.Data.Email,
                username = result.Data.Username,
                firstName = result.Data.FirstName,
                lastName = result.Data.LastName,
                role = result.Data.Role
            }
        });
    }

    // ============ CURRENT USER ============

    [Authorize]
    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        var userId = GetUserId();
        var userType = GetUserType();
        var email = User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value
                    ?? User.FindFirst("email")?.Value;
        var role = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
        var clubRoles = User.FindAll("clubRole").Select(c => c.Value).ToList();

        return Ok(new
        {
            userId,
            userType,
            email,
            role,
            clubRoles
        });
    }

    // ============ HELPERS ============

    private void SetRefreshTokenCookie(string refreshToken)
    {
        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.Strict,
            Expires = DateTime.UtcNow.AddDays(7)
        };
        Response.Cookies.Append("refreshToken", refreshToken, cookieOptions);
    }

    private int GetUserId()
    {
        var sub = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                  ?? User.FindFirst("sub")?.Value
                  ?? User.FindFirst("userId")?.Value;
        return int.TryParse(sub, out var id) ? id : 0;
    }

    private string GetUserType()
    {
        return User.FindFirst("userType")?.Value ?? "";
    }
}

public class RefreshTokenRequest
{
    public string RefreshToken { get; set; } = string.Empty;
}

public class VerifyEmailRequest
{
    public string Token { get; set; } = string.Empty;
}

public class PasswordValidationRequest
{
    public string Password { get; set; } = string.Empty;
}

public class EmailValidationRequest
{
    public string Email { get; set; } = string.Empty;
}
