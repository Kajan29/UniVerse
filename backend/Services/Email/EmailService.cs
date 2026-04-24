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

    private string GetEmailWrapper(string headerGradient, string headerIcon, string headerTitle, string headerSubtitle, string content)
    {
        return $@"
<!DOCTYPE html>
<html lang='en'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <meta http-equiv='X-UA-Compatible' content='IE=edge'>
    <title>{headerTitle}</title>
    <!--[if mso]>
    <noscript>
        <xml>
            <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
            </o:OfficeDocumentSettings>
        </xml>
    </noscript>
    <![endif]-->
</head>
<body style='margin:0;padding:0;background-color:#f0f4f8;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;'>
    <table cellpadding='0' cellspacing='0' border='0' width='100%' style='min-width:320px;background-color:#f0f4f8;'>
        <tr>
            <td align='center' style='padding:40px 20px;'>
                <!-- Main Container -->
                <table cellpadding='0' cellspacing='0' border='0' width='100%' style='max-width:560px;background-color:#ffffff;border-radius:20px;box-shadow:0 10px 40px rgba(0,0,0,0.1);overflow:hidden;'>
                    <!-- Header with gradient -->
                    <tr>
                        <td style='background:{headerGradient};padding:40px 40px 35px;text-align:center;'>
                            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                                <tr>
                                    <td align='center'>
                                        <div style='width:80px;height:80px;background:rgba(255,255,255,0.2);border-radius:50%;line-height:80px;font-size:40px;margin-bottom:20px;'>{headerIcon}</div>
                                        <h1 style='color:#ffffff;margin:0;font-size:26px;font-weight:700;letter-spacing:-0.5px;'>{headerTitle}</h1>
                                        {(string.IsNullOrEmpty(headerSubtitle) ? "" : $"<p style='color:rgba(255,255,255,0.85);margin:10px 0 0;font-size:14px;font-weight:500;'>{headerSubtitle}</p>")}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style='padding:40px 40px 30px;'>
                            {content}
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style='background:linear-gradient(180deg,#f8fafc 0%,#f1f5f9 100%);padding:28px 40px;border-top:1px solid #e2e8f0;'>
                            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                                <tr>
                                    <td align='center'>
                                        <table cellpadding='0' cellspacing='0' border='0'>
                                            <tr>
                                                <td style='padding-right:8px;'>
                                                    <div style='width:32px;height:32px;background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%);border-radius:8px;line-height:32px;text-align:center;font-size:16px;'>🎓</div>
                                                </td>
                                                <td>
                                                    <span style='color:#4f46e5;font-size:18px;font-weight:700;letter-spacing:-0.5px;'>UniVerse</span>
                                                </td>
                                            </tr>
                                        </table>
                                        <p style='color:#94a3b8;font-size:12px;margin:12px 0 0;line-height:1.5;'>
                                            University Management System<br>
                                            © {DateTime.UtcNow.Year} UniVerse. All rights reserved.
                                        </p>
                                        <p style='color:#cbd5e1;font-size:11px;margin:12px 0 0;'>
                                            This is an automated message. Please do not reply directly.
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
    }

    private async Task<bool> SendEmailAsync(string to, string subject, string htmlBody)
    {
        var smtpHost = Environment.GetEnvironmentVariable("SMTP_HOST") ?? _config["Smtp:Host"] ?? "smtp.gmail.com";
        var smtpPort = int.Parse(Environment.GetEnvironmentVariable("SMTP_PORT") ?? _config["Smtp:Port"] ?? "587");
        var smtpUser = Environment.GetEnvironmentVariable("SMTP_USERNAME") ?? _config["Smtp:Username"] ?? "";
        var smtpPass = Environment.GetEnvironmentVariable("SMTP_PASSWORD") ?? _config["Smtp:Password"] ?? "";
        var fromEmail = Environment.GetEnvironmentVariable("SMTP_FROM_EMAIL") ?? _config["Smtp:FromEmail"] ?? smtpUser;
        var fromName = Environment.GetEnvironmentVariable("SMTP_FROM_NAME") ?? _config["Smtp:FromName"] ?? "UniVerse System";

        if (string.IsNullOrEmpty(smtpHost) || string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPass))
        {
            _logger.LogWarning("Email not sent to {Email}: SMTP settings are missing (host/user/password).", to);
            return false;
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
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send email to {Email}", to);
            return false;
        }
    }

    public async Task SendOTPEmailAsync(string email, string otpCode, string firstName)
    {
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#4f46e5;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 28px;'>
                Welcome to UniVerse! Please use the verification code below to complete your email verification:
            </p>
            <!-- OTP Code Display -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%' style='margin-bottom:28px;'>
                <tr>
                    <td align='center'>
                        <div style='background:linear-gradient(135deg,#f8fafc 0%,#f1f5f9 100%);border:2px dashed #c7d2fe;border-radius:16px;padding:28px 20px;'>
                            <p style='color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 14px;font-weight:600;'>Verification Code</p>
                            <div style='background:#ffffff;border-radius:12px;padding:16px 28px;display:inline-block;border:1px solid #e2e8f0;box-shadow:0 2px 8px rgba(99,102,241,0.1);'>
                                <span style='font-family:Monaco,Consolas,monospace;font-size:36px;font-weight:800;letter-spacing:10px;color:#4f46e5;'>{otpCode}</span>
                            </div>
                            <p style='color:#ef4444;font-size:13px;margin:18px 0 0;font-weight:500;'>
                                ⏱ Expires in 10 minutes
                            </p>
                        </div>
                    </td>
                </tr>
            </table>
            <!-- Security Notice -->
            <div style='background:#fef3c7;border-radius:12px;padding:16px 20px;border-left:4px solid #f59e0b;'>
                <p style='color:#92400e;font-size:13px;margin:0;line-height:1.5;'>
                    <strong>🔒 Security Tip:</strong> Never share this code with anyone. UniVerse will never ask for your verification code.
                </p>
            </div>
            <p style='color:#94a3b8;font-size:13px;margin:24px 0 0;line-height:1.5;'>
                If you didn't request this code, you can safely ignore this email.
            </p>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#a855f7 100%)",
            "✉️",
            "Verify Your Email",
            "UniVerse Security Verification",
            content
        );
        await SendEmailAsync(email, "UniVerse – Verify Your Email (OTP)", body);
    }

    public async Task SendApprovalNotificationAsync(string email, string firstName, bool approved, string? notes = null)
    {
        var subject = approved ? "Account Approved!" : "Account Application Update";
        
        if (approved)
        {
            var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
            var content = $@"
                <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Dear <strong style='color:#059669;'>{firstName}</strong>,</p>
                <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                    Great news! Your UniVerse account has been reviewed and approved. You now have full access to the platform.
                </p>
                <!-- Success Box -->
                <div style='background:linear-gradient(135deg,#ecfdf5 0%,#d1fae5 100%);border-radius:16px;padding:24px;margin-bottom:28px;border:1px solid #a7f3d0;'>
                    <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                        <tr>
                            <td width='50' valign='top'>
                                <div style='width:44px;height:44px;background:#059669;border-radius:50%;line-height:44px;text-align:center;font-size:22px;'>✓</div>
                            </td>
                            <td style='padding-left:16px;'>
                                <p style='color:#065f46;font-size:16px;font-weight:600;margin:0 0 6px;'>Account Activated</p>
                                <p style='color:#047857;font-size:14px;margin:0;'>Your account is ready to use</p>
                            </td>
                        </tr>
                    </table>
                </div>
                <!-- CTA Button -->
                <table cellpadding='0' cellspacing='0' border='0' width='100%' style='margin-bottom:24px;'>
                    <tr>
                        <td align='center'>
                            <a href='{baseUrl}/login' style='display:inline-block;background:linear-gradient(135deg,#059669 0%,#10b981 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:16px 48px;border-radius:12px;box-shadow:0 4px 14px rgba(5,150,105,0.4);'>
                                🚀 Login to UniVerse
                            </a>
                        </td>
                    </tr>
                </table>
                <p style='color:#94a3b8;font-size:13px;margin:0;line-height:1.5;text-align:center;'>
                    Start exploring all the features available to you.
                </p>";

            var body = GetEmailWrapper(
                "linear-gradient(135deg,#059669 0%,#10b981 50%,#34d399 100%)",
                "🎉",
                "Congratulations!",
                "Your account has been approved",
                content
            );
            await SendEmailAsync(email, subject, body);
        }
        else
        {
            var content = $@"
                <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Dear <strong>{firstName}</strong>,</p>
                <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                    Thank you for your interest in UniVerse. After careful review, we regret to inform you that we are unable to approve your account at this time.
                </p>
                {(notes != null ? $@"
                <!-- Reason Box -->
                <div style='background:#fef2f2;border-radius:12px;padding:20px;margin-bottom:24px;border-left:4px solid #ef4444;'>
                    <p style='color:#991b1b;font-size:14px;font-weight:600;margin:0 0 8px;'>📋 Reason for Decision:</p>
                    <p style='color:#dc2626;font-size:14px;margin:0;line-height:1.5;'>{notes}</p>
                </div>" : "")}
                <!-- Help Box -->
                <div style='background:#f8fafc;border-radius:12px;padding:20px;border:1px solid #e2e8f0;'>
                    <p style='color:#475569;font-size:14px;margin:0;line-height:1.5;'>
                        <strong>Need Help?</strong><br>
                        If you believe this decision was made in error or have questions, please contact your administrator or support team.
                    </p>
                </div>";

            var body = GetEmailWrapper(
                "linear-gradient(135deg,#f97316 0%,#fb923c 50%,#fdba74 100%)",
                "📋",
                "Application Update",
                "Account review completed",
                content
            );
            await SendEmailAsync(email, subject, body);
        }
    }

    public async Task SendVerificationEmailAsync(string email, string token)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var link = $"{baseUrl}/verify-email?token={token}&email={email}";
        
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Welcome to <strong style='color:#0ea5e9;'>UniVerse</strong>!</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 28px;'>
                You're just one step away from accessing your account. Click the button below to verify your email address:
            </p>
            <!-- CTA Button -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%' style='margin-bottom:28px;'>
                <tr>
                    <td align='center'>
                        <a href='{link}' style='display:inline-block;background:linear-gradient(135deg,#0ea5e9 0%,#38bdf8 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:18px 52px;border-radius:12px;box-shadow:0 4px 14px rgba(14,165,233,0.4);'>
                            ✓ Verify Email Address
                        </a>
                    </td>
                </tr>
            </table>
            <!-- Alternative Link -->
            <div style='background:#f8fafc;border-radius:12px;padding:20px;margin-bottom:24px;'>
                <p style='color:#64748b;font-size:13px;margin:0 0 10px;font-weight:600;'>Button not working? Copy and paste this link:</p>
                <p style='color:#0ea5e9;font-size:12px;margin:0;word-break:break-all;background:#ffffff;padding:12px;border-radius:8px;border:1px solid #e2e8f0;'>{link}</p>
            </div>
            <!-- Expiry Notice -->
            <div style='background:#fef3c7;border-radius:12px;padding:16px 20px;border-left:4px solid #f59e0b;'>
                <p style='color:#92400e;font-size:13px;margin:0;line-height:1.5;'>
                    <strong>⏱ Time Sensitive:</strong> This verification link expires in 24 hours.
                </p>
            </div>
            <p style='color:#94a3b8;font-size:13px;margin:24px 0 0;line-height:1.5;'>
                If you didn't create an account with UniVerse, please ignore this email.
            </p>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#0ea5e9 0%,#38bdf8 50%,#7dd3fc 100%)",
            "📧",
            "Verify Your Email",
            "One more step to activate your account",
            content
        );
        await SendEmailAsync(email, "UniVerse – Verify Your Email", body);
    }

    public async Task SendPasswordResetEmailAsync(string email, string firstName, string resetToken)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var link = $"{baseUrl}/reset-password?token={resetToken}&email={email}";
        
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#dc2626;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 28px;'>
                We received a request to reset your password. Click the button below to create a new password:
            </p>
            <!-- CTA Button -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%' style='margin-bottom:28px;'>
                <tr>
                    <td align='center'>
                        <a href='{link}' style='display:inline-block;background:linear-gradient(135deg,#dc2626 0%,#ef4444 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:18px 52px;border-radius:12px;box-shadow:0 4px 14px rgba(220,38,38,0.4);'>
                            🔐 Reset My Password
                        </a>
                    </td>
                </tr>
            </table>
            <!-- Alternative Link -->
            <div style='background:#f8fafc;border-radius:12px;padding:20px;margin-bottom:24px;'>
                <p style='color:#64748b;font-size:13px;margin:0 0 10px;font-weight:600;'>Can't click the button? Copy this link:</p>
                <p style='color:#dc2626;font-size:12px;margin:0;word-break:break-all;background:#ffffff;padding:12px;border-radius:8px;border:1px solid #e2e8f0;'>{link}</p>
            </div>
            <!-- Security Warning -->
            <div style='background:#fef2f2;border-radius:12px;padding:16px 20px;border-left:4px solid #ef4444;'>
                <p style='color:#991b1b;font-size:13px;margin:0;line-height:1.5;'>
                    <strong>⚠️ Security Alert:</strong> This link expires in 1 hour. If you didn't request this reset, your account may be compromised. Please secure your account immediately.
                </p>
            </div>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#dc2626 0%,#ef4444 50%,#f87171 100%)",
            "🔑",
            "Password Reset",
            "Secure your account",
            content
        );
        await SendEmailAsync(email, "UniVerse – Password Reset", body);
    }

    public async Task SendPasswordResetOTPAsync(string email, string otpCode, string firstName)
    {
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#dc2626;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 28px;'>
                We received a request to reset your password. Use the code below to proceed:
            </p>
            <!-- OTP Code Display -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%' style='margin-bottom:28px;'>
                <tr>
                    <td align='center'>
                        <div style='background:linear-gradient(135deg,#fef2f2 0%,#fee2e2 100%);border:2px dashed #fca5a5;border-radius:16px;padding:28px 20px;'>
                            <p style='color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 14px;font-weight:600;'>Password Reset Code</p>
                            <div style='background:#ffffff;border-radius:12px;padding:16px 28px;display:inline-block;border:1px solid #fecaca;box-shadow:0 2px 8px rgba(220,38,38,0.1);'>
                                <span style='font-family:Monaco,Consolas,monospace;font-size:36px;font-weight:800;letter-spacing:10px;color:#dc2626;'>{otpCode}</span>
                            </div>
                            <p style='color:#ef4444;font-size:13px;margin:18px 0 0;font-weight:500;'>
                                ⏱ Expires in 10 minutes
                            </p>
                        </div>
                    </td>
                </tr>
            </table>
            <!-- Security Warning -->
            <div style='background:#fef3c7;border-radius:12px;padding:16px 20px;border-left:4px solid #f59e0b;'>
                <p style='color:#92400e;font-size:13px;margin:0;line-height:1.5;'>
                    <strong>🔒 Security Notice:</strong> Never share this code. UniVerse staff will never ask for your reset code.
                </p>
            </div>
            <p style='color:#94a3b8;font-size:13px;margin:24px 0 0;line-height:1.5;'>
                If you didn't request this, please ignore this email. Your password will remain unchanged.
            </p>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#dc2626 0%,#ef4444 50%,#f87171 100%)",
            "🔐",
            "Password Reset Code",
            "Enter this code to reset your password",
            content
        );
        await SendEmailAsync(email, "UniVerse – Password Reset Code", body);
    }

    public async Task SendWelcomeEmailAsync(string email, string firstName)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#059669;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                Welcome aboard! Your UniVerse account has been successfully created. We're excited to have you join our community.
            </p>
            <!-- Features Box -->
            <div style='background:linear-gradient(135deg,#f0fdf4 0%,#dcfce7 100%);border-radius:16px;padding:24px;margin-bottom:28px;border:1px solid #bbf7d0;'>
                <p style='color:#166534;font-size:15px;font-weight:600;margin:0 0 16px;'>🎯 What you can do now:</p>
                <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                    <tr>
                        <td style='padding:8px 0;'>
                            <span style='color:#059669;font-size:14px;'>✓</span>
                            <span style='color:#047857;font-size:14px;margin-left:10px;'>Access your personalized dashboard</span>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:8px 0;'>
                            <span style='color:#059669;font-size:14px;'>✓</span>
                            <span style='color:#047857;font-size:14px;margin-left:10px;'>Connect with your university community</span>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:8px 0;'>
                            <span style='color:#059669;font-size:14px;'>✓</span>
                            <span style='color:#047857;font-size:14px;margin-left:10px;'>Explore clubs, events, and activities</span>
                        </td>
                    </tr>
                </table>
            </div>
            <!-- CTA Button -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%' style='margin-bottom:24px;'>
                <tr>
                    <td align='center'>
                        <a href='{baseUrl}/login' style='display:inline-block;background:linear-gradient(135deg,#059669 0%,#10b981 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:18px 52px;border-radius:12px;box-shadow:0 4px 14px rgba(5,150,105,0.4);'>
                            🚀 Get Started
                        </a>
                    </td>
                </tr>
            </table>
            <p style='color:#94a3b8;font-size:13px;margin:0;line-height:1.5;text-align:center;'>
                Thank you for joining UniVerse!
            </p>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#059669 0%,#10b981 50%,#34d399 100%)",
            "🎓",
            "Welcome to UniVerse!",
            "Your journey begins here",
            content
        );
        await SendEmailAsync(email, "Welcome to UniVerse!", body);
    }

    public async Task SendNotificationEmailAsync(string email, string subject, string notificationBody)
    {
        var content = $@"
            <div style='color:#475569;font-size:15px;line-height:1.7;'>
                {notificationBody}
            </div>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#a855f7 100%)",
            "🔔",
            "Notification",
            "UniVerse System Alert",
            content
        );
        await SendEmailAsync(email, subject, body);
    }

    public async Task SendEventRequestReviewEmailAsync(
        string email,
        string firstName,
        string eventName,
        string requestLabel,
        bool approved,
        string? reviewMessage = null,
        DateTime? meetingTimeUtc = null,
        string? meetingLocation = null,
        string? meetingNotes = null,
        string? arrivalInstructions = null)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var subject = approved
            ? $"UniVerse - {requestLabel} approved"
            : $"UniVerse - {requestLabel} update";

        var meetingBlock = approved && (
            meetingTimeUtc.HasValue ||
            !string.IsNullOrWhiteSpace(meetingLocation) ||
            !string.IsNullOrWhiteSpace(meetingNotes) ||
            !string.IsNullOrWhiteSpace(arrivalInstructions));

        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                Your <strong>{requestLabel}</strong> for <strong>{eventName}</strong> has been
                <strong style='color:{(approved ? "#059669" : "#dc2626")};'>{(approved ? "approved" : "rejected")}</strong>.
            </p>
            {(string.IsNullOrWhiteSpace(reviewMessage) ? string.Empty : $@"
            <div style='background:{(approved ? "#ecfdf5" : "#fef2f2")};border-radius:12px;padding:18px 20px;margin-bottom:24px;border-left:4px solid {(approved ? "#10b981" : "#ef4444")};'>
                <p style='color:#334155;font-size:14px;font-weight:600;margin:0 0 8px;'>Message from Event Management</p>
                <p style='color:#475569;font-size:14px;line-height:1.6;margin:0;'>{reviewMessage}</p>
            </div>")}
            {(meetingBlock ? $@"
            <div style='background:#eff6ff;border-radius:16px;padding:24px;margin-bottom:24px;border:1px solid #bfdbfe;'>
                <p style='color:#1d4ed8;font-size:16px;font-weight:700;margin:0 0 14px;'>Meeting Details</p>
                {(meetingTimeUtc.HasValue ? $@"
                <p style='color:#334155;font-size:14px;margin:0 0 10px;line-height:1.6;'>
                    <strong>Time:</strong> {meetingTimeUtc.Value:MMMM dd, yyyy 'at' HH:mm} UTC
                </p>" : string.Empty)}
                {(!string.IsNullOrWhiteSpace(meetingLocation) ? $@"
                <p style='color:#334155;font-size:14px;margin:0 0 10px;line-height:1.6;'>
                    <strong>Location:</strong> {meetingLocation}
                </p>" : string.Empty)}
                {(!string.IsNullOrWhiteSpace(meetingNotes) ? $@"
                <p style='color:#334155;font-size:14px;margin:0 0 10px;line-height:1.6;'>
                    <strong>Meeting Notes:</strong> {meetingNotes}
                </p>" : string.Empty)}
                {(!string.IsNullOrWhiteSpace(arrivalInstructions) ? $@"
                <p style='color:#334155;font-size:14px;margin:0;line-height:1.6;'>
                    <strong>Arrival Instructions:</strong> {arrivalInstructions}
                </p>" : string.Empty)}
            </div>" : string.Empty)}
            <div style='background:#f8fafc;border-radius:12px;padding:18px 20px;margin-bottom:24px;border:1px solid #e2e8f0;'>
                <p style='color:#475569;font-size:14px;margin:0;line-height:1.6;'>
                    {(approved
                        ? "Please keep this information ready and arrive on time if meeting details were provided."
                        : "If you need more details, please check your notifications or contact the Event Management team.")}
                </p>
            </div>
            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                <tr>
                    <td align='center'>
                        <a href='{baseUrl}/events' style='display:inline-block;background:linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:16px 42px;border-radius:12px;box-shadow:0 4px 14px rgba(79,70,229,0.35);'>
                            View Events
                        </a>
                    </td>
                </tr>
            </table>";

        var body = GetEmailWrapper(
            approved
                ? "linear-gradient(135deg,#059669 0%,#10b981 50%,#34d399 100%)"
                : "linear-gradient(135deg,#dc2626 0%,#ef4444 50%,#f97316 100%)",
            approved ? "OK" : "!",
            approved ? "Request Approved" : "Request Update",
            eventName,
            content
        );

        await SendEmailAsync(email, subject, body);
    }

    public async Task SendStudentCredentialsAsync(string email, string firstName, string studentId, string password)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#0ea5e9;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                Your student account has been created successfully! Below are your login credentials:
            </p>
            <!-- Credentials Card -->
            <div style='background:linear-gradient(135deg,#f0f9ff 0%,#e0f2fe 100%);border-radius:16px;padding:28px;margin-bottom:24px;border:1px solid #bae6fd;'>
                <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                    <tr>
                        <td style='padding:12px 0;border-bottom:1px solid #bae6fd;'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Student ID</p>
                            <p style='color:#0369a1;font-size:20px;font-weight:700;margin:0;font-family:Monaco,Consolas,monospace;'>{studentId}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:12px 0;border-bottom:1px solid #bae6fd;'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Email</p>
                            <p style='color:#0369a1;font-size:16px;font-weight:600;margin:0;'>{email}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:12px 0;'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Temporary Password</p>
                            <div style='background:#ffffff;border-radius:8px;padding:12px 16px;border:2px dashed #0ea5e9;'>
                                <span style='color:#dc2626;font-size:18px;font-weight:700;font-family:Monaco,Consolas,monospace;letter-spacing:1px;'>{password}</span>
                            </div>
                        </td>
                    </tr>
                </table>
            </div>
            <!-- Warning Box -->
            <div style='background:#fef3c7;border-radius:12px;padding:18px 20px;margin-bottom:28px;border-left:4px solid #f59e0b;'>
                <p style='color:#92400e;font-size:14px;margin:0;line-height:1.5;'>
                    <strong>⚠️ Important:</strong> You must change your password upon first login. Keep your credentials secure and don't share them with anyone.
                </p>
            </div>
            <!-- CTA Button -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                <tr>
                    <td align='center'>
                        <a href='{baseUrl}/login' style='display:inline-block;background:linear-gradient(135deg,#0ea5e9 0%,#38bdf8 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:18px 52px;border-radius:12px;box-shadow:0 4px 14px rgba(14,165,233,0.4);'>
                            🔐 Login Now
                        </a>
                    </td>
                </tr>
            </table>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#0ea5e9 0%,#38bdf8 50%,#7dd3fc 100%)",
            "🎓",
            "Student Account Created",
            "Your credentials are ready",
            content
        );
        await SendEmailAsync(email, "UniVerse – Your Student Account Credentials", body);
    }

    public async Task SendAdminCredentialsAsync(string email, string firstName, string password, bool isSuperAdmin)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var roleTitle = isSuperAdmin ? "Super Admin" : "Admin";
        var roleIcon = isSuperAdmin ? "👑" : "🛡️";
        var gradient = isSuperAdmin 
            ? "linear-gradient(135deg,#7c3aed 0%,#a855f7 50%,#c084fc 100%)" 
            : "linear-gradient(135deg,#4f46e5 0%,#6366f1 50%,#818cf8 100%)";
        
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#7c3aed;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                You have been granted <strong>{roleTitle}</strong> access to the UniVerse management portal.
            </p>
            <!-- Role Badge -->
            <div style='text-align:center;margin-bottom:24px;'>
                <span style='display:inline-block;background:linear-gradient(135deg,{(isSuperAdmin ? "#7c3aed 0%,#a855f7 100%" : "#4f46e5 0%,#6366f1 100%")});color:#ffffff;font-size:14px;font-weight:600;padding:10px 24px;border-radius:24px;'>
                    {roleIcon} {roleTitle} Access Granted
                </span>
            </div>
            <!-- Credentials Card -->
            <div style='background:{(isSuperAdmin ? "linear-gradient(135deg,#faf5ff 0%,#f3e8ff 100%)" : "linear-gradient(135deg,#eef2ff 0%,#e0e7ff 100%)")};border-radius:16px;padding:28px;margin-bottom:24px;border:1px solid {(isSuperAdmin ? "#e9d5ff" : "#c7d2fe")};'>
                <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                    <tr>
                        <td style='padding:12px 0;border-bottom:1px solid {(isSuperAdmin ? "#e9d5ff" : "#c7d2fe")};'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Role</p>
                            <p style='color:{(isSuperAdmin ? "#7c3aed" : "#4f46e5")};font-size:18px;font-weight:700;margin:0;'>{roleIcon} {roleTitle}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:12px 0;border-bottom:1px solid {(isSuperAdmin ? "#e9d5ff" : "#c7d2fe")};'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Email</p>
                            <p style='color:{(isSuperAdmin ? "#7c3aed" : "#4f46e5")};font-size:16px;font-weight:600;margin:0;'>{email}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:12px 0;'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Temporary Password</p>
                            <div style='background:#ffffff;border-radius:8px;padding:12px 16px;border:2px dashed {(isSuperAdmin ? "#a855f7" : "#6366f1")};'>
                                <span style='color:#dc2626;font-size:18px;font-weight:700;font-family:Monaco,Consolas,monospace;letter-spacing:1px;'>{password}</span>
                            </div>
                        </td>
                    </tr>
                </table>
            </div>
            <!-- Security Warning -->
            <div style='background:#fef2f2;border-radius:12px;padding:18px 20px;margin-bottom:28px;border-left:4px solid #ef4444;'>
                <p style='color:#991b1b;font-size:14px;margin:0;line-height:1.5;'>
                    <strong>🔒 Security Notice:</strong> Change your password immediately after first login. This is a privileged account - all actions are logged and monitored.
                </p>
            </div>
            <!-- CTA Button -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                <tr>
                    <td align='center'>
                        <a href='{baseUrl}/login' style='display:inline-block;background:{gradient};color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:18px 52px;border-radius:12px;box-shadow:0 4px 14px rgba(124,58,237,0.4);'>
                            🔐 Access Admin Portal
                        </a>
                    </td>
                </tr>
            </table>";

        var body = GetEmailWrapper(
            gradient,
            roleIcon,
            $"{roleTitle} Account",
            "Privileged access granted",
            content
        );
        await SendEmailAsync(email, $"UniVerse – Your {roleTitle} Account Credentials", body);
    }

    public async Task SendCredentialsEmailAsync(string email, string firstName, string username, string password, string userType)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#2563eb;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                Your <strong>{userType}</strong> account has been created on the UniVerse portal. Here are your login credentials:
            </p>
            <!-- Credentials Card -->
            <div style='background:linear-gradient(135deg,#eff6ff 0%,#dbeafe 100%);border-radius:16px;padding:28px;margin-bottom:24px;border:1px solid #bfdbfe;'>
                <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                    <tr>
                        <td style='padding:12px 0;border-bottom:1px solid #bfdbfe;'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Account Type</p>
                            <p style='color:#2563eb;font-size:18px;font-weight:700;margin:0;'>{userType}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:12px 0;border-bottom:1px solid #bfdbfe;'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Username</p>
                            <p style='color:#2563eb;font-size:16px;font-weight:600;margin:0;font-family:Monaco,Consolas,monospace;'>{username}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:12px 0;border-bottom:1px solid #bfdbfe;'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Email</p>
                            <p style='color:#2563eb;font-size:16px;font-weight:600;margin:0;'>{email}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:12px 0;'>
                            <p style='color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Temporary Password</p>
                            <div style='background:#ffffff;border-radius:8px;padding:12px 16px;border:2px dashed #3b82f6;'>
                                <span style='color:#dc2626;font-size:18px;font-weight:700;font-family:Monaco,Consolas,monospace;letter-spacing:1px;'>{password}</span>
                            </div>
                        </td>
                    </tr>
                </table>
            </div>
            <!-- Warning Box -->
            <div style='background:#fef3c7;border-radius:12px;padding:18px 20px;margin-bottom:28px;border-left:4px solid #f59e0b;'>
                <p style='color:#92400e;font-size:14px;margin:0;line-height:1.5;'>
                    <strong>⚠️ Important:</strong> You must change your password on first login. Keep your credentials secure.
                </p>
            </div>
            <!-- CTA Button -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                <tr>
                    <td align='center'>
                        <a href='{baseUrl}/login' style='display:inline-block;background:linear-gradient(135deg,#2563eb 0%,#3b82f6 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:18px 52px;border-radius:12px;box-shadow:0 4px 14px rgba(37,99,235,0.4);'>
                            🔐 Login Now
                        </a>
                    </td>
                </tr>
            </table>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#2563eb 0%,#3b82f6 50%,#60a5fa 100%)",
            "👤",
            "Account Created",
            $"Your {userType} credentials",
            content
        );
        await SendEmailAsync(email, "UniVerse – Your Account Has Been Created", body);
    }

    public async Task SendPasswordChangedNotificationAsync(string email, string firstName)
    {
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#059669;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                Your password has been changed successfully. You can now use your new password to log in to UniVerse.
            </p>
            <!-- Success Box -->
            <div style='background:linear-gradient(135deg,#f0fdf4 0%,#dcfce7 100%);border-radius:16px;padding:24px;margin-bottom:24px;border:1px solid #bbf7d0;'>
                <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                    <tr>
                        <td align='center'>
                            <div style='width:60px;height:60px;background:#059669;border-radius:50%;line-height:60px;text-align:center;font-size:28px;margin-bottom:16px;'>✓</div>
                            <p style='color:#166534;font-size:18px;font-weight:700;margin:0;'>Password Updated Successfully</p>
                        </td>
                    </tr>
                </table>
            </div>
            <!-- Security Warning -->
            <div style='background:#fef2f2;border-radius:12px;padding:18px 20px;margin-bottom:24px;border-left:4px solid #ef4444;'>
                <p style='color:#991b1b;font-size:14px;margin:0;line-height:1.5;'>
                    <strong>🔒 Security Alert:</strong> If you did not make this change, please contact your administrator immediately and secure your account.
                </p>
            </div>
            <!-- Time Stamp -->
            <div style='background:#f8fafc;border-radius:12px;padding:16px 20px;text-align:center;'>
                <p style='color:#64748b;font-size:13px;margin:0;'>
                    <strong>Changed at:</strong> {DateTime.UtcNow:MMMM dd, yyyy} at {DateTime.UtcNow:HH:mm} UTC
                </p>
            </div>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#059669 0%,#10b981 50%,#34d399 100%)",
            "✓",
            "Password Changed",
            "Your password was updated successfully",
            content
        );
        await SendEmailAsync(email, "UniVerse – Password Changed Successfully", body);
    }

    public async Task<bool> SendAccountBlockedNotificationAsync(string email, string firstName, string reason)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";

        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#b91c1c;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                Your UniVerse account has been temporarily blocked by an administrator.
            </p>
            <div style='background:linear-gradient(135deg,#fef2f2 0%,#fee2e2 100%);border-radius:16px;padding:22px;margin-bottom:24px;border:1px solid #fecaca;'>
                <p style='color:#7f1d1d;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px;font-weight:600;'>Reason</p>
                <p style='color:#b91c1c;font-size:15px;font-weight:600;margin:0;line-height:1.5;'>{reason}</p>
            </div>
            <div style='background:#eff6ff;border-radius:12px;padding:18px 20px;margin-bottom:24px;border-left:4px solid #3b82f6;'>
                <p style='color:#1d4ed8;font-size:14px;margin:0;line-height:1.6;'>
                    If you think this was a mistake or need help, please contact us by creating a support ticket from the Contact page.
                </p>
            </div>
            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                <tr>
                    <td align='center'>
                        <a href='{baseUrl}/contact' style='display:inline-block;background:linear-gradient(135deg,#1d4ed8 0%,#2563eb 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:16px 42px;border-radius:12px;box-shadow:0 4px 14px rgba(37,99,235,0.35);'>
                            Contact Support
                        </a>
                    </td>
                </tr>
            </table>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#dc2626 0%,#ef4444 50%,#f97316 100%)",
            "🔒",
            "Account Blocked",
            "Administrative account status update",
            content
        );

        return await SendEmailAsync(email, "UniVerse – Your Account Has Been Blocked", body);
    }

    public async Task SendStudyAreaRestrictionNotificationAsync(string email, string firstName, string reason, int restrictHours, DateTime restrictedUntilUtc, string? adminNotes = null)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";
        var durationLabel = restrictHours == 1 ? "1 hour" : $"{restrictHours} hours";

        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#b91c1c;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                An administrator has applied a temporary restriction to your study-area booking access after reviewing a report associated with your account.
            </p>
            <div style='background:linear-gradient(135deg,#fef2f2 0%,#fee2e2 100%);border-radius:16px;padding:24px;margin-bottom:24px;border:1px solid #fecaca;'>
                <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                    <tr>
                        <td style='padding:10px 0;border-bottom:1px solid #fecaca;'>
                            <p style='color:#7f1d1d;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Restriction Period</p>
                            <p style='color:#991b1b;font-size:18px;font-weight:700;margin:0;'>{durationLabel}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:10px 0;border-bottom:1px solid #fecaca;'>
                            <p style='color:#7f1d1d;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Restricted Until</p>
                            <p style='color:#991b1b;font-size:16px;font-weight:600;margin:0;'>{restrictedUntilUtc:MMMM dd, yyyy 'at' HH:mm} UTC</p>
                        </td>
                    </tr>
                    <tr>
                        <td style='padding:10px 0;'>
                            <p style='color:#7f1d1d;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Reason</p>
                            <p style='color:#b91c1c;font-size:15px;font-weight:600;margin:0;'>{reason}</p>
                        </td>
                    </tr>
                </table>
            </div>
            {(string.IsNullOrWhiteSpace(adminNotes) ? string.Empty : $@"
            <div style='background:#fff7ed;border-radius:12px;padding:18px 20px;margin-bottom:24px;border-left:4px solid #fb923c;'>
                <p style='color:#9a3412;font-size:14px;font-weight:600;margin:0 0 8px;'>Admin Note</p>
                <p style='color:#c2410c;font-size:14px;margin:0;line-height:1.5;'>{adminNotes}</p>
            </div>")}
            <div style='background:#eff6ff;border-radius:12px;padding:18px 20px;margin-bottom:24px;border-left:4px solid #3b82f6;'>
                <p style='color:#1d4ed8;font-size:14px;margin:0;line-height:1.5;'>
                    You can continue using the rest of UniVerse normally. If you believe this decision was made in error, please contact the admin team for clarification.
                </p>
            </div>
            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                <tr>
                    <td align='center'>
                        <a href='{baseUrl}/study-area' style='display:inline-block;background:linear-gradient(135deg,#1d4ed8 0%,#2563eb 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:16px 42px;border-radius:12px;box-shadow:0 4px 14px rgba(37,99,235,0.35);'>
                            View Study Area
                        </a>
                    </td>
                </tr>
            </table>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#dc2626 0%,#ef4444 50%,#f97316 100%)",
            "⛔",
            "Study Area Access Restricted",
            "Temporary booking restriction applied",
            content
        );

        await SendEmailAsync(email, "UniVerse – Study Area Access Restricted", body);
    }

    public async Task SendStudyAreaUnrestrictNotificationAsync(string email, string firstName, string? adminNotes = null)
    {
        var baseUrl = Environment.GetEnvironmentVariable("APP_BASE_URL") ?? _config["App:BaseUrl"] ?? "http://localhost:5173";

        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#059669;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;'>
                Great news! An administrator has removed the temporary restriction on your study-area booking access. You can now book study seats again.
            </p>
            <div style='background:linear-gradient(135deg,#ecfdf5 0%,#d1fae5 100%);border-radius:16px;padding:24px;margin-bottom:24px;border:1px solid #a7f3d0;'>
                <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                    <tr>
                        <td style='padding:10px 0;'>
                            <p style='color:#065f46;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;font-weight:600;'>Status</p>
                            <p style='color:#047857;font-size:18px;font-weight:700;margin:0;'>✅ Access Restored</p>
                        </td>
                    </tr>
                </table>
            </div>
            {(string.IsNullOrWhiteSpace(adminNotes) ? string.Empty : $@"
            <div style='background:#eff6ff;border-radius:12px;padding:18px 20px;margin-bottom:24px;border-left:4px solid #3b82f6;'>
                <p style='color:#1d4ed8;font-size:14px;font-weight:600;margin:0 0 8px;'>Admin Note</p>
                <p style='color:#1e40af;font-size:14px;margin:0;line-height:1.5;'>{adminNotes}</p>
            </div>")}
            <table cellpadding='0' cellspacing='0' border='0' width='100%'>
                <tr>
                    <td align='center'>
                        <a href='{baseUrl}/study-area' style='display:inline-block;background:linear-gradient(135deg,#059669 0%,#10b981 100%);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:16px 42px;border-radius:12px;box-shadow:0 4px 14px rgba(16,185,129,0.35);'>
                            Book a Study Seat
                        </a>
                    </td>
                </tr>
            </table>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#059669 0%,#10b981 50%,#34d399 100%)",
            "✅",
            "Study Area Access Restored",
            "Your booking restriction has been lifted",
            content
        );

        await SendEmailAsync(email, "UniVerse – Study Area Access Restored", body);
    }

    public async Task SendPasswordChangeOTPAsync(string email, string otpCode, string firstName)
    {
        var content = $@"
            <p style='color:#1e293b;font-size:16px;margin:0 0 20px;line-height:1.6;'>Hello <strong style='color:#6366f1;'>{firstName}</strong>,</p>
            <p style='color:#475569;font-size:15px;line-height:1.6;margin:0 0 28px;'>
                You have requested to change your password. Use the verification code below to complete the process:
            </p>
            <!-- OTP Code Display -->
            <table cellpadding='0' cellspacing='0' border='0' width='100%' style='margin-bottom:28px;'>
                <tr>
                    <td align='center'>
                        <div style='background:linear-gradient(135deg,#eef2ff 0%,#e0e7ff 100%);border:2px dashed #a5b4fc;border-radius:16px;padding:28px 20px;'>
                            <p style='color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 14px;font-weight:600;'>Verification Code</p>
                            <div style='background:#ffffff;border-radius:12px;padding:16px 28px;display:inline-block;border:1px solid #c7d2fe;box-shadow:0 2px 8px rgba(99,102,241,0.1);'>
                                <span style='font-family:Monaco,Consolas,monospace;font-size:36px;font-weight:800;letter-spacing:10px;color:#6366f1;'>{otpCode}</span>
                            </div>
                            <p style='color:#ef4444;font-size:13px;margin:18px 0 0;font-weight:500;'>
                                ⏱ Expires in 10 minutes
                            </p>
                        </div>
                    </td>
                </tr>
            </table>
            <!-- Security Warning -->
            <div style='background:#fef3c7;border-radius:12px;padding:16px 20px;border-left:4px solid #f59e0b;'>
                <p style='color:#92400e;font-size:13px;margin:0;line-height:1.5;'>
                    <strong>⚠️ Security Warning:</strong> Never share this code with anyone. UniVerse staff will never ask for your verification code.
                </p>
            </div>
            <p style='color:#94a3b8;font-size:13px;margin:24px 0 0;line-height:1.5;'>
                If you didn't request this code, you can safely ignore this email. Your password will remain unchanged.
            </p>";

        var body = GetEmailWrapper(
            "linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#a855f7 100%)",
            "🔐",
            "Password Change Request",
            "UniVerse Security Verification",
            content
        );
        await SendEmailAsync(email, "UniVerse – Password Change Verification Code", body);
    }
}
