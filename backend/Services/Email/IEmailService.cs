namespace UniVerse.Api.Services.Email;

public interface IEmailService
{
    Task SendVerificationEmailAsync(string email, string token);
    Task SendPasswordResetEmailAsync(string email, string firstName, string resetToken);
    Task SendPasswordResetOTPAsync(string email, string otpCode, string firstName);
    Task SendPasswordChangeOTPAsync(string email, string otpCode, string firstName);
    Task SendWelcomeEmailAsync(string email, string firstName);
    Task SendNotificationEmailAsync(string email, string subject, string body);
    Task SendCredentialsEmailAsync(string email, string firstName, string username, string password, string userType);
    Task SendStudentCredentialsAsync(string email, string firstName, string studentId, string password);
    Task SendAdminCredentialsAsync(string email, string firstName, string password, bool isSuperAdmin);
    Task SendApprovalNotificationAsync(string email, string firstName, bool approved, string? notes = null);
    Task SendEventRequestReviewEmailAsync(
        string email,
        string firstName,
        string eventName,
        string requestLabel,
        bool approved,
        string? reviewMessage = null,
        DateTime? meetingTimeUtc = null,
        string? meetingLocation = null,
        string? meetingNotes = null,
        string? arrivalInstructions = null);
    Task SendPasswordChangedNotificationAsync(string email, string firstName);
    Task<bool> SendAccountBlockedNotificationAsync(string email, string firstName, string reason);
    Task SendStudyAreaRestrictionNotificationAsync(string email, string firstName, string reason, int restrictHours, DateTime restrictedUntilUtc, string? adminNotes = null);
    Task SendStudyAreaUnrestrictNotificationAsync(string email, string firstName, string? adminNotes = null);
    Task SendOTPEmailAsync(string email, string otpCode, string firstName);
}
