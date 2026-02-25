namespace UniVerse.Api.Models.Authentication;

public class EmailOTP
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string OtpCode { get; set; } = string.Empty;
    public string Purpose { get; set; } = "registration"; // registration, password_reset, email_change, admin-password-change
    public bool IsVerified { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }
    public DateTime? VerifiedAt { get; set; }
    public int Attempts { get; set; } = 0;
    public int MaxAttempts { get; set; } = 5;

    public bool IsValid()
    {
        return !IsVerified &&
               DateTime.UtcNow < ExpiresAt &&
               Attempts < MaxAttempts;
    }

    public bool IsExpired()
    {
        return DateTime.UtcNow >= ExpiresAt;
    }
}
