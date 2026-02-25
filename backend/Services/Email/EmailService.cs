// TODO: Implement EmailService
namespace UniVerse.Api.Services.Email;

public class EmailService : IEmailService
{
    // TODO: Inject SMTP configuration

    public async Task SendVerificationEmailAsync(string email, string token)
    {
        // TODO: Implement email verification sending
        throw new NotImplementedException();
    }

    public async Task SendPasswordResetEmailAsync(string email, string token)
    {
        // TODO: Implement password reset email
        throw new NotImplementedException();
    }

    public async Task SendWelcomeEmailAsync(string email, string firstName)
    {
        // TODO: Implement welcome email
        throw new NotImplementedException();
    }

    public async Task SendNotificationEmailAsync(string email, string subject, string body)
    {
        // TODO: Implement generic notification email
        throw new NotImplementedException();
    }
}
