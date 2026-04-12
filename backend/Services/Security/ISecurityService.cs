using UniVerse.Api.DTOs.Auth;

namespace UniVerse.Api.Services.Security;

/// <summary>
/// Security service for password validation, email validation, and CAPTCHA generation.
/// </summary>
public interface ISecurityService
{
    /// <summary>
    /// Validate password strength and return detailed issues
    /// </summary>
    PasswordValidationErrorDto ValidatePassword(string password);

    /// <summary>
    /// Validate email format and return detailed issues
    /// </summary>
    EmailValidationErrorDto ValidateEmail(string email);

    /// <summary>
    /// Generate CAPTCHA challenge (simple math problem)
    /// </summary>
    CaptchaChallenge GenerateMathChallengeCapcha();

    /// <summary>
    /// Verify CAPTCHA answer
    /// </summary>
    bool VerifyCaptcha(string challengeToken, string answer);

    /// <summary>
    /// Store CAPTCHA challenge for later verification
    /// </summary>
    void StoreCaptchaChallenge(CaptchaChallenge challenge, string correctAnswer);

    /// <summary>
    /// Is CAPTCHA required based on failed attempts
    /// </summary>
    bool IsCaptchaRequired(string ipAddress, int failedAttempts);
}
