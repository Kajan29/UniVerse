namespace UniVerse.Api.Models.Authentication;

/// <summary>
/// Admin user who manages the system
/// </summary>
public class Admin : BaseUser
{
    /// <summary>
    /// Admin role: admin or superadmin
    /// </summary>
    public string Role { get; set; } = "admin";
    
    /// <summary>
    /// Department the admin belongs to
    /// </summary>
    public string? Department { get; set; }
}
