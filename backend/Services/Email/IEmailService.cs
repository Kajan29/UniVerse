// TODO: Implement IEmailService interface
namespace UniVerse.Api.Services.Email;

public interface IEmailService
{
    Task SendVerificationEmailAsync(string email, string token);
    Task SendPasswordResetEmailAsync(string email, string token);
    Task SendWelcomeEmailAsync(string email, string firstName);
    Task SendNotificationEmailAsync(string email, string subject, string body);
}
