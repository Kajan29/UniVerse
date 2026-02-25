using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;

namespace UniVerse.Api.Services.Email;

public class EmailValidationService : IEmailValidationService
{
    private readonly ILogger<EmailValidationService> _logger;

    // List of common disposable/fake email domains to block
    private readonly HashSet<string> _disposableEmailDomains = new(StringComparer.OrdinalIgnoreCase)
    {
        "tempmail.com", "10minutemail.com", "guerrillamail.com",
        "mailinator.com", "throwaway.email", "temp-mail.org",
        "fakeinbox.com", "trashmail.com", "yopmail.com"
    };

    // List of trusted email domains (universities, major providers)
    private readonly HashSet<string> _trustedDomains = new(StringComparer.OrdinalIgnoreCase)
    {
        "gmail.com", "yahoo.com", "outlook.com", "hotmail.com",
        "live.com", "icloud.com", "protonmail.com", "mail.com",
        "aol.com", "zoho.com", "gmx.com", "yandex.com"
    };

    public EmailValidationService(ILogger<EmailValidationService> logger)
    {
        _logger = logger;
    }

    public async Task<(bool IsValid, string Message)> ValidateRealEmailAsync(string email)
    {
        // Step 1: Format validation
        if (!IsValidEmailFormat(email))
        {
            return (false, "Invalid email format");
        }

        var domain = email.Split('@')[1].ToLower();

        // Step 2: Check if it's a disposable email
        if (_disposableEmailDomains.Contains(domain))
        {
            return (false, "Disposable email addresses are not allowed. Please use a real email address.");
        }

        // Step 3: Check if domain is trusted (fast path)
        if (_trustedDomains.Contains(domain))
        {
            return (true, "Valid email");
        }

        // Step 4: Check if domain has DNS records (indicates real email server)
        var hasRealDomain = await IsRealDomainAsync(domain);
        if (!hasRealDomain)
        {
            return (false, "Email domain does not exist or cannot receive emails. Please use a valid email address.");
        }

        // Step 5: Check for university/educational domains
        if (domain.EndsWith(".edu") || domain.EndsWith(".ac.uk") ||
            domain.EndsWith(".edu.au") || domain.Contains(".edu."))
        {
            return (true, "Valid educational email");
        }

        return (true, "Valid email");
    }

    public bool IsValidEmailFormat(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
            return false;

        try
        {
            var emailRegex = new Regex(
                @"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$",
                RegexOptions.IgnoreCase);

            return emailRegex.IsMatch(email);
        }
        catch
        {
            return false;
        }
    }

    public async Task<bool> IsRealDomainAsync(string domain)
    {
        try
        {
            var hostEntry = await Dns.GetHostEntryAsync(domain);
            return hostEntry.AddressList.Length > 0;
        }
        catch (SocketException)
        {
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogWarning("Error validating domain {Domain}: {Message}", domain, ex.Message);
            return true; // If validation fails due to network issues, allow it
        }
    }
}
