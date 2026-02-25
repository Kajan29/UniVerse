// TODO: Implement IEmailValidationService interface
namespace UniVerse.Api.Services.Email;

public interface IEmailValidationService
{
    bool IsValidEmail(string email);
    bool IsUniversityEmail(string email);
}
