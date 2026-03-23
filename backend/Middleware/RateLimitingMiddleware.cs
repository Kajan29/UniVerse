using System.Collections.Concurrent;
using System.Net;

namespace UniVerse.Api.Middleware;

/// <summary>
/// Middleware to protect against DoS/DDoS attacks and brute force attacks using rate limiting.
/// Tracks requests per IP address and endpoint to enforce rate limits.
/// </summary>
public class RateLimitingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<RateLimitingMiddleware> _logger;
    private readonly IWebHostEnvironment _environment;

    // Store request timestamps per IP
    private static readonly ConcurrentDictionary<string, Queue<DateTime>> RequestTimestamps 
        = new ConcurrentDictionary<string, Queue<DateTime>>();

    // More strict limits for auth endpoints
    private static readonly ConcurrentDictionary<string, Queue<DateTime>> AuthEndpointTimestamps 
        = new ConcurrentDictionary<string, Queue<DateTime>>();

    // Track failed login attempts per IP
    private static readonly ConcurrentDictionary<string, (int Count, DateTime FirstAttempt)> FailedLoginsByIp 
        = new ConcurrentDictionary<string, (int, DateTime)>();

    public RateLimitingMiddleware(
        RequestDelegate next,
        ILogger<RateLimitingMiddleware> logger,
        IWebHostEnvironment environment)
    {
        _next = next;
        _logger = logger;
        _environment = environment;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var ipAddress = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";

        // Normalize IPv6 localhost
        if (ipAddress == "::1") ipAddress = "127.0.0.1";

        var path = context.Request.Path.Value ?? "";
        var method = context.Request.Method;

        // Do not rate-limit CORS preflight requests.
        if (HttpMethods.IsOptions(method))
        {
            await _next(context);
            return;
        }

        // Allow local development traffic without throttling.
        if (_environment.IsDevelopment() && IsLocalhost(ipAddress))
        {
            await _next(context);
            return;
        }

        // Apply stricter rate limiting for authentication endpoints
        var isAuthEndpoint = path.Contains("/api/auth/", StringComparison.OrdinalIgnoreCase);

        if (isAuthEndpoint)
        {
            // Very strict for login/register endpoints to prevent brute force
            if (IsRateLimited(ipAddress, path, method, isAuthEndpoint: true))
            {
                _logger.LogWarning($"Rate limit exceeded for IP {ipAddress} on endpoint {path}");
                context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                context.Response.Headers["Retry-After"] = "60";
                await context.Response.WriteAsJsonAsync(new
                {
                    message = "Too many requests. Please try again later.",
                    retryAfter = 60
                });
                return;
            }

            // Check for suspicious pattern: many failed login attempts from same IP
            if (path.Contains("/login", StringComparison.OrdinalIgnoreCase))
            {
                if (IsIpBlockedDueToFailedAttempts(ipAddress))
                {
                    _logger.LogWarning($"IP {ipAddress} blocked due to multiple failed login attempts");
                    context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                    await context.Response.WriteAsJsonAsync(new
                    {
                        message = "Too many failed login attempts from this IP. Please try again after 1 hour.",
                        retryAfter = 3600
                    });
                    return;
                }
            }
        }
        else if (!path.Contains("/health", StringComparison.OrdinalIgnoreCase))
        {
            // General rate limiting for non-auth endpoints (more relaxed)
            if (IsRateLimited(ipAddress, path, method, isAuthEndpoint: false))
            {
                _logger.LogWarning($"Rate limit exceeded for IP {ipAddress} on endpoint {path}");
                context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                context.Response.Headers["Retry-After"] = "30";
                await context.Response.WriteAsJsonAsync(new
                {
                    message = "Too many requests. Please slow down.",
                    retryAfter = 30
                });
                return;
            }
        }

        await _next(context);
    }

    private bool IsRateLimited(string ipAddress, string path, string method, bool isAuthEndpoint)
    {
        var now = DateTime.UtcNow;
        var windowSeconds = isAuthEndpoint ? 60 : 300; // 1 min for auth, 5 min for others
        var maxRequests = isAuthEndpoint ? 5 : 100; // 5 requests/min for auth, 100/5min for others
        var requestKey = isAuthEndpoint
            ? $"{ipAddress}:{method}:{path.ToLowerInvariant()}"
            : ipAddress;

        if (isAuthEndpoint)
        {
            var timestamps = AuthEndpointTimestamps.AddOrUpdate(requestKey,
                CreateQueueWithItem(now),
                (key, queue) =>
                {
                    // Remove old timestamps outside the window
                    while (queue.Count > 0 && queue.Peek().AddSeconds(windowSeconds) < now)
                        queue.Dequeue();

                    if (queue.Count < maxRequests)
                        queue.Enqueue(now);

                    return queue;
                });

            return timestamps.Count >= maxRequests;
        }
        else
        {
            var timestamps = RequestTimestamps.AddOrUpdate(requestKey,
                CreateQueueWithItem(now),
                (key, queue) =>
                {
                    // Remove old timestamps outside the window
                    while (queue.Count > 0 && queue.Peek().AddSeconds(windowSeconds) < now)
                        queue.Dequeue();

                    if (queue.Count < maxRequests)
                        queue.Enqueue(now);

                    return queue;
                });

            return timestamps.Count >= maxRequests;
        }
    }

    private static Queue<DateTime> CreateQueueWithItem(DateTime item)
    {
        var queue = new Queue<DateTime>();
        queue.Enqueue(item);
        return queue;
    }

    private static bool IsLocalhost(string ipAddress)
    {
        return ipAddress == "127.0.0.1"
               || ipAddress == "::1"
               || ipAddress.Equals("localhost", StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>
    /// Track failed login attempts to block IPs with suspicious activity.
    /// </summary>
    public static void RecordFailedLoginAttempt(string ipAddress)
    {
        if (ipAddress == "::1") ipAddress = "127.0.0.1";

        var now = DateTime.UtcNow;
        var oneHourAgo = now.AddHours(-1);

        FailedLoginsByIp.AddOrUpdate(ipAddress,
            (1, now),
            (key, current) =>
            {
                // Reset counter if older than 1 hour
                if (current.FirstAttempt < oneHourAgo)
                    return (1, now);

                return (current.Count + 1, current.FirstAttempt);
            });
    }

    /// <summary>
    /// Check if an IP should be temporarily blocked due to multiple failed login attempts.
    /// </summary>
    private bool IsIpBlockedDueToFailedAttempts(string ipAddress)
    {
        if (FailedLoginsByIp.TryGetValue(ipAddress, out var data))
        {
            var (count, firstAttempt) = data;
            var oneHourAgo = DateTime.UtcNow.AddHours(-1);

            // If within 1 hour and more than 10 failed attempts, block
            if (firstAttempt > oneHourAgo && count > 10)
                return true;
        }

        return false;
    }

    /// <summary>
    /// Reset failed login attempts for an IP after successful login.
    /// </summary>
    public static void ClearFailedLoginAttempts(string ipAddress)
    {
        if (ipAddress == "::1") ipAddress = "127.0.0.1";
        FailedLoginsByIp.TryRemove(ipAddress, out _);
    }
}
