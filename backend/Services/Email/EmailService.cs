using System.Net;
using System.Net.Mail;

namespace UniVerse.Api.Services.Email;

public class EmailService : IEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration config, ILogger<EmailService> logger)
    {
        _config = config;
        _logger = logger;
    }

    private async Task SendEmailAsync(string to, string subject, string htmlBody)
    {
        var smtpHost = Environment.GetEnvironmentVariable("SMTP_HOST") ?? _config["Smtp:Host"] ?? "smtp.gmail.com";
        var smtpPort = int.Parse(Environment.GetEnvironmentVariable("SMTP_PORT") ?? _config["Smtp:Port"] ?? "587");
        var smtpUser = Environment.GetEnvironmentVariable("SMTP_USERNAME") ?? _config["Smtp:Username"] ?? "";
        var smtpPass = Environment.GetEnvironmentVariable("SMTP_PASSWORD") ?? _config["Smtp:Password"] ?? "";
        var fromEmail = Environment.GetEnvironmentVariable("SMTP_FROM_EMAIL") ?? _config["Smtp:FromEmail"] ?? smtpUser;
        var fromName = Environment.GetEnvironmentVariable("SMTP_FROM_NAME") ?? _config["Smtp:FromName"] ?? "UniVerse System";

        using var client = new SmtpClient(smtpHost, smtpPort)
        {
            Credentials = new NetworkCredential(smtpUser, smtpPass),
            EnableSsl = true
        };

        var message = new MailMessage
        {
            From = new MailAddress(fromEmail, fromName),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };
        message.To.Add(to);

        try
        {
            await client.SendMailAsync(message);
            _logger.LogInformation("Email sent to {Email}: {Subject}", to, subject);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send email to {Email}", to);
            // Don't rethrow — email failure shouldn't block operations
        }
    }

    public async Task SendVerificationEmailAsync(string email, string token)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var link = $"{baseUrl}/verify-email?token={token}";
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>UniVerse – Verify Your Email</h2>
            <p>Click the button below to verify your email address:</p>
            <a href='{link}' style='display:inline-block;padding:12px 24px;background:#4a90d9;color:#fff;text-decoration:none;border-radius:6px;'>Verify Email</a>
            <p style='color:#888;margin-top:20px;font-size:12px;'>If you didn't request this, please ignore this email.</p>
        </div>";
        await SendEmailAsync(email, "UniVerse – Verify Your Email", body);
    }

    public async Task SendPasswordResetEmailAsync(string email, string token)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var link = $"{baseUrl}/reset-password?token={token}";
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>UniVerse – Password Reset</h2>
            <p>Click the button below to reset your password:</p>
            <a href='{link}' style='display:inline-block;padding:12px 24px;background:#4a90d9;color:#fff;text-decoration:none;border-radius:6px;'>Reset Password</a>
            <p style='color:#888;margin-top:20px;font-size:12px;'>This link expires in 30 minutes.</p>
        </div>";
        await SendEmailAsync(email, "UniVerse – Password Reset", body);
    }

    public async Task SendWelcomeEmailAsync(string email, string firstName)
    {
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>Welcome to UniVerse, {firstName}!</h2>
            <p>Your account has been created successfully. You can now log in to the UniVerse portal.</p>
        </div>";
        await SendEmailAsync(email, "Welcome to UniVerse!", body);
    }

    public async Task SendNotificationEmailAsync(string email, string subject, string body)
    {
        var wrapped = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>UniVerse Notification</h2>
            <div>{body}</div>
        </div>";
        await SendEmailAsync(email, subject, wrapped);
    }

    public async Task SendCredentialsEmailAsync(string email, string firstName, string username, string password, string userType)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>UniVerse – Your Account Credentials</h2>
            <p>Hello <strong>{firstName}</strong>,</p>
            <p>An account has been created for you as <strong>{userType}</strong> on the UniVerse portal.</p>
            <table style='border-collapse:collapse;margin:16px 0;'>
                <tr><td style='padding:8px 16px;font-weight:bold;'>Username:</td><td style='padding:8px 16px;'>{username}</td></tr>
                <tr><td style='padding:8px 16px;font-weight:bold;'>Email:</td><td style='padding:8px 16px;'>{email}</td></tr>
                <tr><td style='padding:8px 16px;font-weight:bold;'>Password:</td><td style='padding:8px 16px;font-family:monospace;background:#f4f4f4;border-radius:4px;'>{password}</td></tr>
            </table>
            <p style='color:#e74c3c;font-weight:bold;'>⚠ You must change your password on first login.</p>
            <a href='{baseUrl}/login' style='display:inline-block;padding:12px 24px;background:#4a90d9;color:#fff;text-decoration:none;border-radius:6px;margin-top:10px;'>Login Now</a>
        </div>";
        await SendEmailAsync(email, "UniVerse – Your Account Has Been Created", body);
    }
}
