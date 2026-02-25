namespace UniVerse.Api.DTOs.Auth;

public class AuthResponseDto
{
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
    
    /// <summary>
    /// UserType: Admin or User
    /// </summary>
    public string UserType { get; set; } = string.Empty;
    
    public int UserId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string? Username { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public bool IsFirstLogin { get; set; }
    
    /// <summary>
    /// Role: For Admin (admin/superadmin), For User (NormalStudent/MediaClub/SportsClub/EventManagement)
    /// </summary>
    public string Role { get; set; } = string.Empty;
}
