using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Auth;

public class LoginDto
{
    /// <summary>
    /// Accepts either an email address or a username.
    /// </summary>
    [Required]
    public string Identifier { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;

    /// <summary>
    /// UserType: Admin or User
    /// </summary>
    public string UserType { get; set; } = "User";
}
