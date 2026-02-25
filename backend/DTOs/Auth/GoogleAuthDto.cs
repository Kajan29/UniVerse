using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Auth;

public class GoogleAuthDto
{
    [Required]
    public string IdToken { get; set; } = string.Empty;

    public string? UserType { get; set; } = "User"; // Default to User
}
