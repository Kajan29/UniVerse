namespace UniVerse.Api.Services.Email;

public interface IEmailService
{
    Task SendVerificationEmailAsync(string email, string token);
    Task SendPasswordResetEmailAsync(string email, string token);
    Task SendWelcomeEmailAsync(string email, string firstName);
    Task SendNotificationEmailAsync(string email, string subject, string body);
    Task SendCredentialsEmailAsync(string email, string firstName, string username, string password, string userType);
}
