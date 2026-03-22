using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Auth;

/// <summary>
/// CAPTCHA verification token - simple human verification challenge
/// </summary>
public class CaptchaVerificationDto
{
    /// <summary>
    /// Unique challenge token sent to frontend
    /// </summary>
    [Required]
    public string ChallengeToken { get; set; } = string.Empty;

    /// <summary>
    /// User's answer to the challenge
    /// </summary>
    [Required]
    public string Answer { get; set; } = string.Empty;
}

/// <summary>
/// CAPTCHA challenge response with visual puzzle
/// </summary>
public class CaptchaChallenge
{
    /// <summary>
    /// Unique token for this challenge
    /// </summary>
    public string ChallengeToken { get; set; } = string.Empty;

    /// <summary>
    /// Base64 encoded challenge image (simple math problem, pattern, etc.)
    /// </summary>
    public string ChallengeImage { get; set; } = string.Empty;

    /// <summary>
    /// Type of challenge: "math", "pattern", "text"
    /// </summary>
    public string ChallengeType { get; set; } = "math";

    /// <summary>
    /// When this challenge expires (10 minutes)
    /// </summary>
    public DateTime ExpiresAt { get; set; } = DateTime.UtcNow.AddMinutes(10);
}

/// <summary>
/// Detailed password validation error response
/// </summary>
public class PasswordValidationErrorDto
{
    /// <summary>
    /// Overall validation status
    /// </summary>
    public bool IsValid { get; set; }

    /// <summary>
    /// List of specific issues with the password
    /// </summary>
    public List<string> Issues { get; set; } = new();

    /// <summary>
    /// Password strength rating (Weak, Fair, Good, Strong)
    /// </summary>
    public string StrengthRating { get; set; } = "Weak";

    /// <summary>
    /// Password strength percentage (0-100)
    /// </summary>
    public int StrengthPercentage { get; set; }
}

/// <summary>
/// Detailed email validation error response
/// </summary>
public class EmailValidationErrorDto
{
    /// <summary>
    /// Whether email is valid
    /// </summary>
    public bool IsValid { get; set; }

    /// <summary>
    /// Specific issue with the email
    /// </summary>
    public string Issue { get; set; } = string.Empty;

    /// <summary>
    /// Human-readable suggestion
    /// </summary>
    public string Suggestion { get; set; } = string.Empty;
}

/// <summary>
/// Enhanced register DTO with CAPTCHA
/// </summary>
public class RegisterWithCaptchaDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string Password { get; set; } = string.Empty;

    [Required]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    public string LastName { get; set; } = string.Empty;

    public string Role { get; set; } = "NormalStudent";

    public string? Department { get; set; }
    public string? PhoneNumber { get; set; }

    /// <summary>
    /// CAPTCHA verification token and answer
    /// </summary>
    [Required]
    public CaptchaVerificationDto Captcha { get; set; } = new();
}

/// <summary>
/// Enhanced login DTO with CAPTCHA and password strength requirement
/// </summary>
public class LoginWithCaptchaDto
{
    [Required]
    public string Identifier { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;

    public string UserType { get; set; } = "User";

    /// <summary>
    /// CAPTCHA verification - required after 3 failed attempts
    /// </summary>
    public CaptchaVerificationDto? Captcha { get; set; }
}
