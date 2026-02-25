namespace UniVerse.Api.Services.Email;

public interface IEmailValidationService
{
    Task<(bool IsValid, string Message)> ValidateRealEmailAsync(string email);
    bool IsValidEmailFormat(string email);
    Task<bool> IsRealDomainAsync(string domain);
}
