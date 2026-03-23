using System.Collections.Concurrent;

namespace UniVerse.Api.Services.Auth;

/// <summary>
/// Tracks failed login attempts per IP address to detect attack patterns
/// and determine when CAPTCHA verification is required.
/// </summary>
public interface ILoginAttemptTrackingService
{
    /// <summary>
    /// Record a failed login attempt for the IP/identifier pair.
    /// </summary>
    void RecordFailedAttempt(string ipAddress, string identifier);

    /// <summary>
    /// Check if CAPTCHA is required based on recent failed attempts.
    /// </summary>
    bool IsCaptchaRequired(string ipAddress);

    /// <summary>
    /// Clear failed attempts for an IP after successful login
    /// </summary>
    void ClearFailedAttempts(string ipAddress);

    /// <summary>
    /// Get remaining attempts before CAPTCHA is required
    /// </summary>
    int GetRemainingAttempts(string ipAddress);

    /// <summary>
    /// Check if account should be locked based on failed attempts
    /// </summary>
    bool ShouldLockAccount(int failedAttempts);
}

public class LoginAttemptTrackingService : ILoginAttemptTrackingService
{
    private readonly ILogger<LoginAttemptTrackingService> _logger;

    // Track failed attempts per IP: IP -> List of (identifier, timestamp)
    private static readonly ConcurrentDictionary<string, List<(string Identifier, DateTime Timestamp)>> 
        FailedAttemptsByIp = new();

    // Configuration
    private const int CAPTCHA_REQUIRED_AFTER_ATTEMPTS = 2;
    private const int ACCOUNT_LOCKOUT_THRESHOLD = 5;
    private const int TRACKING_WINDOW_MINUTES = 60;

    public LoginAttemptTrackingService(ILogger<LoginAttemptTrackingService> logger)
    {
        _logger = logger;
    }

    public void RecordFailedAttempt(string ipAddress, string identifier)
    {
        if (string.IsNullOrEmpty(ipAddress)) 
            ipAddress = "unknown";

        if (ipAddress == "::1") 
            ipAddress = "127.0.0.1";

        var now = DateTime.UtcNow;
        var trackingStart = now.AddMinutes(-TRACKING_WINDOW_MINUTES);

        var attempts = FailedAttemptsByIp.AddOrUpdate(ipAddress,
            new List<(string, DateTime)> { (identifier, now) },
            (key, existingList) =>
            {
                existingList.RemoveAll(x => x.Timestamp < trackingStart);
                existingList.Add((identifier, now));
                return existingList;
            });

        var recentFailedAttempts = attempts.Count(x => x.Timestamp > trackingStart);
        if (recentFailedAttempts >= CAPTCHA_REQUIRED_AFTER_ATTEMPTS)
        {
            _logger.LogWarning(
                $"CAPTCHA Required: IP {ipAddress} has {recentFailedAttempts} failed attempts. " +
                $"Last attempt: {identifier}");
        }
    }

    public bool IsCaptchaRequired(string ipAddress)
    {
        if (string.IsNullOrEmpty(ipAddress))
            ipAddress = "unknown";

        if (ipAddress == "::1")
            ipAddress = "127.0.0.1";

        var now = DateTime.UtcNow;
        var trackingStart = now.AddMinutes(-TRACKING_WINDOW_MINUTES);

        if (!FailedAttemptsByIp.TryGetValue(ipAddress, out var attempts))
        {
            return false;
        }

        attempts.RemoveAll(x => x.Timestamp < trackingStart);

        var recentFailedAttempts = attempts.Count;
        var requiresCaptcha = recentFailedAttempts >= CAPTCHA_REQUIRED_AFTER_ATTEMPTS;

        return requiresCaptcha;
    }

    public void ClearFailedAttempts(string ipAddress)
    {
        if (string.IsNullOrEmpty(ipAddress)) 
            return;

        if (ipAddress == "::1") 
            ipAddress = "127.0.0.1";

        FailedAttemptsByIp.TryRemove(ipAddress, out _);
        _logger.LogInformation($"Cleared failed attempts for IP: {ipAddress}");
    }

    public int GetRemainingAttempts(string ipAddress)
    {
        if (string.IsNullOrEmpty(ipAddress)) 
            ipAddress = "unknown";

        if (ipAddress == "::1") 
            ipAddress = "127.0.0.1";

        var now = DateTime.UtcNow;
        var trackingStart = now.AddMinutes(-TRACKING_WINDOW_MINUTES);

        if (FailedAttemptsByIp.TryGetValue(ipAddress, out var attempts))
        {
            var recentAttempts = attempts.Count(x => x.Timestamp > trackingStart);
            return Math.Max(0, CAPTCHA_REQUIRED_AFTER_ATTEMPTS - recentAttempts);
        }

        return CAPTCHA_REQUIRED_AFTER_ATTEMPTS;
    }

    public bool ShouldLockAccount(int failedAttempts)
    {
        return failedAttempts >= ACCOUNT_LOCKOUT_THRESHOLD;
    }
}
