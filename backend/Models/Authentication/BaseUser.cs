namespace UniVerse.Api.Models.Authentication;

public abstract class BaseUser
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public bool IsFirstLogin { get; set; } = true;
    public bool MustChangePassword { get; set; } = false;

    // Email Verification
    public bool EmailVerified { get; set; } = false;
    public DateTime? EmailVerifiedAt { get; set; }
    public string? EmailVerificationToken { get; set; }
    public DateTime? EmailVerificationTokenExpiry { get; set; }

    // Google OAuth
    public string? GoogleId { get; set; }
    public string? ProfilePictureUrl { get; set; }

    // Approval System (for Admin roles)
    public string ApprovalStatus { get; set; } = "approved";
    public string? ApprovalNotes { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public int? ApprovedById { get; set; }

    // Account Security
    public int FailedLoginAttempts { get; set; } = 0;
    public DateTime? AccountLockedUntil { get; set; }
    public bool AccountLocked { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public DateTime? LastLoginAt { get; set; }

    // Helper method to check if user can login
    public bool CanLogin(string userType)
    {
        if (userType == "User")
            return EmailVerified;

        if (userType == "Admin")
            return EmailVerified && ApprovalStatus == "approved";

        return false;
    }

    public string GetApprovalMessage()
    {
        return ApprovalStatus switch
        {
            "pending" => "Your account is pending admin approval. You will receive an email notification once approved.",
            "rejected" => $"Your account was not approved. {ApprovalNotes ?? "Please contact support for more information."}",
            "approved" => "Your account is approved and ready to use.",
            _ => "Unknown approval status."
        };
    }
}
