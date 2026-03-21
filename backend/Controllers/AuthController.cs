using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.Auth;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        IAuthService authService,
        ILogger<AuthController> logger)
    {
        _authService = authService;
        _logger = logger;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var ua = HttpContext.Request.Headers["User-Agent"].ToString();
        var result = await _authService.LoginAsync(dto, ip, ua);

        if (!result.Success)
            return Unauthorized(new { message = result.Message });

        // Set refresh token in HTTP-only cookie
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
                lastName = result.Data.LastName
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
