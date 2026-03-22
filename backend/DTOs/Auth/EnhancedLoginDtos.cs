using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Auth;

/// <summary>
/// Enhanced login response that includes CAPTCHA requirement info
/// </summary>
public class EnhancedLoginResponseDto
{
    /// <summary>
    /// Whether login was successful
    /// </summary>
    public bool Success { get; set; }

    /// <summary>
    /// Message to display to user
    /// </summary>
    public string Message { get; set; } = string.Empty;

    /// <summary>
    /// Whether CAPTCHA is required for next attempt
    /// </summary>
    public bool CaptchaRequired { get; set; }

    /// <summary>
    /// How many more wrong attempts before CAPTCHA is required
    /// </summary>
    public int RemainingAttemptsBeforeCaptcha { get; set; }

    /// <summary>
    /// Auth token data (if successful)
    /// </summary>
    public AuthResponseDto? Data { get; set; }
}

/// <summary>
/// Enhanced login DTO with CAPTCHA requirement detected
/// </summary>
public class EnhancedLoginDto
{
    [Required]
    public string Identifier { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;

    public string UserType { get; set; } = "User";

    /// <summary>
    /// CAPTCHA verification (optional - will be required after 2 failed attempts)
    /// </summary>
    public CaptchaVerificationDto? Captcha { get; set; }
}

/// <summary>
/// Response indicating CAPTCHA is required with details
/// </summary>
public class CaptchaRequiredDto
{
    /// <summary>
    /// Whether CAPTCHA must be solved to continue
    /// </summary>
    public bool CaptchaRequired { get; set; } = true;

    /// <summary>
    /// Number of attempts made from this IP
    /// </summary>
    public int AttemptsMade { get; set; }

    /// <summary>
    /// After how many attempts CAPTCHA becomes mandatory
    /// </summary>
    public int CaptchaRequiredAfterAttempts { get; set; } = 2;

    /// <summary>
    /// How many more attempts allowed before lockout
    /// </summary>
    public int RemainingAttemptsBeforeLockout { get; set; }

    /// <summary>
    /// CAPTCHA token for solving
    /// </summary>
    public string? ChallengeToken { get; set; }

    /// <summary>
    /// Base64 encoded CAPTCHA image
    /// </summary>
    public string? ChallengeImage { get; set; }

    /// <summary>
    /// Instruction for user
    /// </summary>
    public string Instruction { get; set; } = "Too many failed login attempts. Please solve the CAPTCHA to continue.";
}
