using System.Text.RegularExpressions;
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

public class SecurityService : ISecurityService
{
    private readonly ILogger<SecurityService> _logger;

    // Store CAPTCHA challenges in memory (in production, use Redis or database)
    private static readonly Dictionary<string, (string Answer, DateTime ExpiresAt)> CaptchaChallenges
        = new Dictionary<string, (string, DateTime)>();

    public SecurityService(ILogger<SecurityService> logger)
    {
        _logger = logger;
    }

    public PasswordValidationErrorDto ValidatePassword(string password)
    {
        var issues = new List<string>();

        if (string.IsNullOrWhiteSpace(password))
        {
            return new PasswordValidationErrorDto
            {
                IsValid = false,
                Issues = new List<string> { "Password is required." },
                StrengthRating = "Weak",
                StrengthPercentage = 0
            };
        }

        // Minimum length check
        if (password.Length < 8)
            issues.Add($"Password must be at least 8 characters long (currently {password.Length} characters).");

        // Maximum length check
        if (password.Length > 128)
            issues.Add("Password cannot exceed 128 characters.");

        // Uppercase check
        if (!Regex.IsMatch(password, @"[A-Z]"))
            issues.Add("Password must contain at least one uppercase letter (A-Z).");

        // Lowercase check
        if (!Regex.IsMatch(password, @"[a-z]"))
            issues.Add("Password must contain at least one lowercase letter (a-z).");

        // Number check
        if (!Regex.IsMatch(password, @"[0-9]"))
            issues.Add("Password must contain at least one number (0-9).");

        // Special character check
        if (!Regex.IsMatch(password, @"[!@#$%^&*()_+\-=\[\]{};:'\"",.<>?/\\|`~]"))
            issues.Add("Password must contain at least one special character (!@#$%^&* etc).");

        // Common patterns to avoid
        var commonPatterns = new[] 
        { 
            "123456", "password", "qwerty", "abc123", "letmein", "admin", "welcome" 
        };
        if (commonPatterns.Any(p => password.Contains(p, StringComparison.OrdinalIgnoreCase)))
            issues.Add("Password contains a commonly used pattern. Please choose something more unique.");

        // Calculate strength
        var strength = CalculatePasswordStrength(password, issues.Count);

        return new PasswordValidationErrorDto
        {
            IsValid = issues.Count == 0,
            Issues = issues,
            StrengthRating = strength.Rating,
            StrengthPercentage = strength.Percentage
        };
    }

    public EmailValidationErrorDto ValidateEmail(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            return new EmailValidationErrorDto
            {
                IsValid = false,
                Issue = "Email is required.",
                Suggestion = "Please provide a valid email address."
            };
        }

        email = email.Trim().ToLower();

        // Basic email format validation
        var emailPattern = @"^[^\s@]+@[^\s@]+\.[^\s@]+$";
        if (!Regex.IsMatch(email, emailPattern))
        {
            return new EmailValidationErrorDto
            {
                IsValid = false,
                Issue = "Email format is invalid.",
                Suggestion = "Use format: example@domain.com"
            };
        }

        // Check for multiple consecutive dots
        if (email.Contains(".."))
        {
            return new EmailValidationErrorDto
            {
                IsValid = false,
                Issue = "Email cannot contain consecutive dots.",
                Suggestion = "Remove extra dots from your email address."
            };
        }

        // Check length
        if (email.Length > 254)
        {
            return new EmailValidationErrorDto
            {
                IsValid = false,
                Issue = "Email is too long.",
                Suggestion = "Email must be less than 254 characters."
            };
        }

        var localPart = email.Split('@')[0];
        
        // Local part max length
        if (localPart.Length > 64)
        {
            return new EmailValidationErrorDto
            {
                IsValid = false,
                Issue = "Email username (before @) is too long.",
                Suggestion = "The part before @ must be 64 characters or less."
            };
        }

        // Check for invalid characters in local part
        if (!Regex.IsMatch(localPart, @"^[a-z0-9._%-]+$"))
        {
            return new EmailValidationErrorDto
            {
                IsValid = false,
                Issue = "Email contains invalid characters.",
                Suggestion = "Use only letters, numbers, dots, dashes, and underscores."
            };
        }

        // Check domain has valid TLD
        var domainPart = email.Split('@')[1];
        if (!Regex.IsMatch(domainPart, @"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$"))
        {
            return new EmailValidationErrorDto
            {
                IsValid = false,
                Issue = "Email domain is invalid.",
                Suggestion = "Check the domain name after @ symbol."
            };
        }

        // Warn about common misspellings
        var commonDomains = new[] { "gmial.com", "yahooo.com", "hotmial.com", "gmai.com" };
        if (commonDomains.Contains(domainPart))
        {
            return new EmailValidationErrorDto
            {
                IsValid = true, // Allow it but warn
                Issue = "Email domain appears to be misspelled.",
                Suggestion = $"Did you mean {GetCorrectDomain(domainPart)}?"
            };
        }

        return new EmailValidationErrorDto
        {
            IsValid = true,
            Issue = string.Empty,
            Suggestion = string.Empty
        };
    }

    public CaptchaChallenge GenerateMathChallengeCapcha()
    {
        var random = new Random();
        var num1 = random.Next(1, 50);
        var num2 = random.Next(1, 50);
        var operation = random.Next(0, 4); // 0: +, 1: -, 2: *, 3: /

        string operatorSymbol;
        int correctAnswer;

        switch (operation)
        {
            case 0: // Addition
                operatorSymbol = "+";
                correctAnswer = num1 + num2;
                break;
            case 1: // Subtraction
                operatorSymbol = "-";
                correctAnswer = num1 - num2;
                break;
            case 2: // Multiplication
                operatorSymbol = "×";
                correctAnswer = num1 * num2;
                break;
            case 3: // Division
                operatorSymbol = "÷";
                // Ensure clean division
                if (num2 == 0) num2 = 1;
                // Adjust so num1 is divisible by num2
                num1 = num2 * random.Next(1, 20);
                correctAnswer = num1 / num2;
                break;
            default:
                throw new InvalidOperationException();
        }

        var challengeToken = Guid.NewGuid().ToString("N");
        var challenge = $"{num1} {operatorSymbol} {num2} = ?";

        var captcha = new CaptchaChallenge
        {
            ChallengeToken = challengeToken,
            ChallengeImage = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(challenge)),
            ChallengeType = "math",
            ExpiresAt = DateTime.UtcNow.AddMinutes(10)
        };

        StoreCaptchaChallenge(captcha, correctAnswer.ToString());

        return captcha;
    }

    public void StoreCaptchaChallenge(CaptchaChallenge challenge, string correctAnswer)
    {
        // Clean up expired challenges
        var expiredTokens = CaptchaChallenges
            .Where(kvp => kvp.Value.ExpiresAt < DateTime.UtcNow)
            .Select(kvp => kvp.Key)
            .ToList();

        foreach (var token in expiredTokens)
            CaptchaChallenges.Remove(token);

        // Store the new challenge
        CaptchaChallenges[challenge.ChallengeToken] = (correctAnswer, challenge.ExpiresAt);

        _logger.LogDebug($"CAPTCHA challenge stored: {challenge.ChallengeToken}");
    }

    public bool VerifyCaptcha(string challengeToken, string answer)
    {
        if (string.IsNullOrWhiteSpace(challengeToken) || string.IsNullOrWhiteSpace(answer))
            return false;

        if (!CaptchaChallenges.TryGetValue(challengeToken, out var challenge))
        {
            _logger.LogWarning($"CAPTCHA challenge not found: {challengeToken}");
            return false;
        }

        // Check expiration
        if (challenge.ExpiresAt < DateTime.UtcNow)
        {
            CaptchaChallenges.Remove(challengeToken);
            _logger.LogWarning($"CAPTCHA challenge expired: {challengeToken}");
            return false;
        }

        // Verify answer (trim whitespace and case-insensitive for text challenges)
        var isValid = challenge.Answer.Trim().Equals(answer.Trim(), StringComparison.OrdinalIgnoreCase);

        if (isValid)
        {
            // Remove used challenge
            CaptchaChallenges.Remove(challengeToken);
            _logger.LogDebug($"CAPTCHA verified successfully: {challengeToken}");
        }
        else
        {
            _logger.LogWarning($"CAPTCHA verification failed: {challengeToken}");
        }

        return isValid;
    }

    public bool IsCaptchaRequired(string ipAddress, int failedAttempts)
    {
        // Require CAPTCHA after 3 failed attempts
        return failedAttempts >= 3;
    }

    private (string Rating, int Percentage) CalculatePasswordStrength(string password, int issueCount)
    {
        var baseScore = 100;
        baseScore -= issueCount * 15; // Deduct points for each issue

        // Bonus for length
        if (password.Length >= 12) baseScore += 10;
        if (password.Length >= 16) baseScore += 10;

        // Bonus for complexity
        var hasUppercase = password.Any(char.IsUpper);
        var hasLowercase = password.Any(char.IsLower);
        var hasNumber = password.Any(char.IsDigit);
        var hasSpecial = Regex.IsMatch(password, @"[!@#$%^&*()_+\-=\[\]{};:'\"",.<>?/\\|`~]");

        var complexityScore = (hasUppercase ? 1 : 0) + (hasLowercase ? 1 : 0) + 
                            (hasNumber ? 1 : 0) + (hasSpecial ? 1 : 0);
        baseScore += complexityScore * 10;

        baseScore = Math.Max(0, Math.Min(100, baseScore));

        return baseScore switch
        {
            >= 80 => ("Strong", baseScore),
            >= 60 => ("Good", baseScore),
            >= 40 => ("Fair", baseScore),
            _ => ("Weak", baseScore)
        };
    }

    private string GetCorrectDomain(string misspelled)
    {
        return misspelled switch
        {
            "gmial.com" => "gmail.com",
            "yahooo.com" => "yahoo.com",
            "hotmial.com" => "hotmail.com",
            "gmai.com" => "gmail.com",
            _ => misspelled
        };
    }
}
