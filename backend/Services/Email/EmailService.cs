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

        if (string.IsNullOrEmpty(smtpHost) || string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPass))
        {
            _logger.LogInformation("[DEV MODE] Email to {Email}: {Subject}\n{Body}", to, subject, htmlBody);
            return;
        }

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
        }
    }

    public async Task SendOTPEmailAsync(string email, string otpCode, string firstName)
    {
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>Welcome to UniVerse, {firstName}!</h2>
            <p>Your verification code is:</p>
            <h1 style='color:#4a90d9;letter-spacing:5px;'>{otpCode}</h1>
            <p>This code will expire in 10 minutes.</p>
            <p style='color:#888;font-size:12px;'>If you didn't request this code, please ignore this email.</p>
        </div>";
        await SendEmailAsync(email, "UniVerse – Verify Your Email (OTP)", body);
    }

    public async Task SendApprovalNotificationAsync(string email, string firstName, bool approved, string? notes = null)
    {
        var subject = approved ? "Account Approved!" : "Account Application Update";
        var body = approved
            ? $@"
            <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
                <h2 style='color:#4a90d9;'>Congratulations, {firstName}!</h2>
                <p>Your UniVerse account has been approved. You can now log in to access the system.</p>
            </div>"
            : $@"
            <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
                <h2 style='color:#4a90d9;'>Account Application Update</h2>
                <p>Dear {firstName},</p>
                <p>Unfortunately, your account application was not approved at this time.</p>
                {(notes != null ? $"<p>Reason: {notes}</p>" : "")}
                <p>If you have any questions, please contact support.</p>
            </div>";
        await SendEmailAsync(email, subject, body);
    }

    public async Task SendVerificationEmailAsync(string email, string token)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var link = $"{baseUrl}/verify-email?token={token}&email={email}";
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>UniVerse – Verify Your Email</h2>
            <p>Click the button below to verify your email address:</p>
            <a href='{link}' style='display:inline-block;padding:12px 24px;background:#4a90d9;color:#fff;text-decoration:none;border-radius:6px;'>Verify Email</a>
            <p>Or copy and paste this link: <span style='color:#666;word-break:break-all;'>{link}</span></p>
            <p style='color:#888;margin-top:20px;font-size:12px;'>This link expires in 24 hours. If you didn't request this, please ignore this email.</p>
        </div>";
        await SendEmailAsync(email, "UniVerse – Verify Your Email", body);
    }

    public async Task SendPasswordResetEmailAsync(string email, string firstName, string resetToken)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var link = $"{baseUrl}/reset-password?token={resetToken}&email={email}";
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>UniVerse – Password Reset</h2>
            <p>Hello, {firstName}!</p>
            <p>We received a request to reset your password. Click the button below:</p>
            <a href='{link}' style='display:inline-block;padding:12px 24px;background:#4a90d9;color:#fff;text-decoration:none;border-radius:6px;'>Reset Password</a>
            <p>Or copy and paste this link: <span style='color:#666;word-break:break-all;'>{link}</span></p>
            <p style='color:#888;margin-top:20px;font-size:12px;'>This link expires in 1 hour. If you didn't request this, please ignore this email.</p>
        </div>";
        await SendEmailAsync(email, "UniVerse – Password Reset", body);
    }

    public async Task SendPasswordResetOTPAsync(string email, string otpCode, string firstName)
    {
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>UniVerse – Password Reset Code</h2>
            <p>Hello, {firstName}!</p>
            <p>Your password reset code is:</p>
            <h1 style='color:#4a90d9;letter-spacing:5px;'>{otpCode}</h1>
            <p>This code will expire in 10 minutes.</p>
            <p style='color:#888;font-size:12px;'>If you didn't request a password reset, please ignore this email.</p>
        </div>";
        await SendEmailAsync(email, "UniVerse – Password Reset Code", body);
    }

    public async Task SendWelcomeEmailAsync(string email, string firstName)
    {
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
            <h2 style='color:#4a90d9;'>Welcome to UniVerse, {firstName}!</h2>
            <p>Your account has been created successfully. You can now log in to the UniVerse portal.</p>
            <p>Thank you for joining us!</p>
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

    public async Task SendStudentCredentialsAsync(string email, string firstName, string studentId, string password)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;padding:30px;border-radius:10px;'>
            <h2 style='color:#4a90d9;text-align:center;'>🎓 UniVerse – Your Student Account</h2>
            <p>Hello <strong>{firstName}</strong>,</p>
            <p>Your student account has been created successfully. Below are your login credentials:</p>
            <div style='background:#f8f9fa;padding:20px;border-radius:8px;margin:20px 0;border-left:4px solid #4a90d9;'>
                <p style='margin:10px 0;'><strong>Student ID:</strong> <span style='font-size:18px;'>{studentId}</span></p>
                <p style='margin:10px 0;'><strong>Email:</strong> {email}</p>
                <p style='margin:10px 0;'><strong>Temporary Password:</strong> <span style='color:#e74c3c;font-size:18px;font-family:monospace;'>{password}</span></p>
            </div>
            <div style='background:#fff3cd;padding:15px;border-radius:8px;border-left:4px solid #ffc107;'>
                <p style='margin:0;color:#856404;'>⚠️ <strong>Important:</strong> You must change your password on first login.</p>
            </div>
            <p style='text-align:center;margin:30px 0;'>
                <a href='{baseUrl}/login' style='display:inline-block;padding:15px 40px;background:#4a90d9;color:#fff;text-decoration:none;border-radius:5px;font-weight:bold;'>🔐 Login Now</a>
            </p>
        </div>";
        await SendEmailAsync(email, "UniVerse – Your Student Account Credentials", body);
    }

    public async Task SendAdminCredentialsAsync(string email, string firstName, string password, bool isSuperAdmin)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var roleTitle = isSuperAdmin ? "Super Admin" : "Admin";
        var body = $@"
        <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;padding:30px;border-radius:10px;'>
            <div style='text-align:center;margin-bottom:30px;background:linear-gradient(135deg,#4a90d9 0%,#764ba2 100%);padding:30px;border-radius:10px;'>
                <h1 style='color:white;margin:0;'>{(isSuperAdmin ? "🌟" : "👤")} {roleTitle} Access</h1>
            </div>
            <h2>Welcome, {firstName}!</h2>
            <p>Your <strong>{roleTitle}</strong> account has been created for the UniVerse portal.</p>
            <div style='background:#f0f4ff;padding:25px;border-radius:8px;margin:20px 0;border-left:4px solid #4a90d9;'>
                <p style='margin:10px 0;'><strong>Role:</strong> <span style='color:#4a90d9;font-size:18px;font-weight:bold;'>{roleTitle}</span></p>
                <p style='margin:10px 0;'><strong>Email:</strong> {email}</p>
                <p style='margin:10px 0;'><strong>Password:</strong> <span style='color:#e74c3c;font-size:18px;font-family:monospace;'>{password}</span></p>
            </div>
            <div style='background:#fff3cd;padding:15px;border-radius:8px;border-left:4px solid #ff6b6b;'>
                <p style='margin:0;color:#856404;'>🔒 <strong>Security Notice:</strong> Please change your password immediately after first login.</p>
            </div>
            <p style='text-align:center;margin:30px 0;'>
                <a href='{baseUrl}/login' style='background:linear-gradient(135deg,#4a90d9 0%,#764ba2 100%);color:white;padding:15px 40px;text-decoration:none;border-radius:5px;display:inline-block;font-weight:bold;'>🔐 Login Now</a>
            </p>
            <p style='color:#999;font-size:14px;text-align:center;'>This is a privileged account. All actions are logged and monitored.</p>
        </div>";
        await SendEmailAsync(email, $"UniVerse – Your {roleTitle} Account Credentials", body);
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

    public async Task SendPasswordChangedNotificationAsync(string email, string firstName)
    {
        var body = $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
</head>
<body style='margin:0;padding:0;background-color:#f4f7fa;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Oxygen,Ubuntu,sans-serif;'>
    <table cellpadding='0' cellspacing='0' border='0' width='100%' style='min-width:320px;background-color:#f4f7fa;'>
        <tr>
            <td align='center' style='padding:40px 20px;'>
                <table cellpadding='0' cellspacing='0' border='0' width='100%' style='max-width:500px;background-color:#ffffff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.08);overflow:hidden;'>
                    <!-- Header -->
                    <tr>
                        <td style='background:linear-gradient(135deg,#22c55e 0%,#16a34a 100%);padding:32px 40px;text-align:center;'>
                            <div style='width:64px;height:64px;background:rgba(255,255,255,0.2);border-radius:50%;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;'>
                                <span style='font-size:32px;'>✓</span>
                            </div>
                            <h1 style='color:#ffffff;margin:0;font-size:24px;font-weight:700;'>Password Changed</h1>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style='padding:40px;'>
                            <p style='color:#1f2937;font-size:16px;margin:0 0 20px;'>Hello <strong>{firstName}</strong>,</p>
                            <p style='color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                                Your password has been changed successfully. You can now use your new password to log in to UniVerse.
                            </p>
                            <div style='background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:20px;margin-bottom:24px;'>
                                <p style='color:#166534;font-size:14px;margin:0;'>
                                    <strong>🔒 Security Notice:</strong><br>
                                    If you did not make this change, please contact your administrator immediately and change your password.
                                </p>
                            </div>
                            <p style='color:#9ca3af;font-size:12px;margin:0;'>
                                Changed at: {DateTime.UtcNow:MMMM dd, yyyy 'at' HH:mm} UTC
                            </p>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style='background:#f9fafb;padding:24px 40px;border-top:1px solid #e5e7eb;'>
                            <p style='color:#9ca3af;font-size:12px;margin:0;text-align:center;'>
                                © {DateTime.UtcNow.Year} UniVerse. All rights reserved.<br>
                                This is an automated message. Please do not reply.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>";
        await SendEmailAsync(email, "UniVerse – Password Changed Successfully", body);
    }

    public async Task SendPasswordChangeOTPAsync(string email, string otpCode, string firstName)
    {
        var body = $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
</head>
<body style='margin:0;padding:0;background-color:#f4f7fa;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Oxygen,Ubuntu,sans-serif;'>
    <table cellpadding='0' cellspacing='0' border='0' width='100%' style='min-width:320px;background-color:#f4f7fa;'>
        <tr>
            <td align='center' style='padding:40px 20px;'>
                <table cellpadding='0' cellspacing='0' border='0' width='100%' style='max-width:500px;background-color:#ffffff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.08);overflow:hidden;'>
                    <!-- Header with gradient -->
                    <tr>
                        <td style='background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#a78bfa 100%);padding:32px 40px;text-align:center;'>
                            <div style='width:64px;height:64px;background:rgba(255,255,255,0.2);border-radius:50%;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;'>
                                <span style='font-size:32px;'>🔐</span>
                            </div>
                            <h1 style='color:#ffffff;margin:0;font-size:24px;font-weight:700;'>Password Change Request</h1>
                            <p style='color:rgba(255,255,255,0.8);margin:8px 0 0;font-size:14px;'>UniVerse Security Verification</p>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style='padding:40px;'>
                            <p style='color:#1f2937;font-size:16px;margin:0 0 20px;'>Hello <strong>{firstName}</strong>,</p>
                            <p style='color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                                You have requested to change your password. Use the verification code below to complete the process:
                            </p>
                            <!-- OTP Code Box -->
                            <div style='background:linear-gradient(135deg,#f8fafc 0%,#f1f5f9 100%);border:2px dashed #cbd5e1;border-radius:16px;padding:24px;text-align:center;margin-bottom:24px;'>
                                <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px;font-weight:600;'>Your Verification Code</p>
                                <div style='display:inline-block;'>
                                    <span style='font-family:monospace;font-size:36px;font-weight:700;letter-spacing:8px;color:#6366f1;background:#fff;padding:12px 24px;border-radius:12px;border:1px solid #e2e8f0;'>{otpCode}</span>
                                </div>
                                <p style='color:#94a3b8;font-size:13px;margin:16px 0 0;'>
                                    ⏱ This code expires in <strong style='color:#ef4444;'>10 minutes</strong>
                                </p>
                            </div>
                            <!-- Warning Box -->
                            <div style='background:#fef3c7;border:1px solid #fcd34d;border-radius:12px;padding:16px;margin-bottom:24px;'>
                                <p style='color:#92400e;font-size:14px;margin:0;'>
                                    <strong>⚠️ Security Warning:</strong><br>
                                    Never share this code with anyone. UniVerse staff will never ask for your verification code.
                                </p>
                            </div>
                            <p style='color:#6b7280;font-size:14px;margin:0;'>
                                If you didn't request this code, you can safely ignore this email. Your password will remain unchanged.
                            </p>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style='background:#f9fafb;padding:24px 40px;border-top:1px solid #e5e7eb;'>
                            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                                <tr>
                                    <td style='text-align:center;'>
                                        <p style='color:#6366f1;font-size:18px;font-weight:700;margin:0 0 8px;'>UniVerse</p>
                                        <p style='color:#9ca3af;font-size:12px;margin:0;'>
                                            University Management System<br>
                                            © {DateTime.UtcNow.Year} All rights reserved.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>";
        await SendEmailAsync(email, "UniVerse – Password Change Verification Code", body);
    }
}
