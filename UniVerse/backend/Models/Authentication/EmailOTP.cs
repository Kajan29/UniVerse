// TODO: Implement EmailOTP model
namespace UniVerse.Api.Models.Authentication;

public class EmailOTP
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string OTP { get; set; } = string.Empty;
    public string Purpose { get; set; } = string.Empty;
    public DateTime ExpiryDate { get; set; }
    public bool IsUsed { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
