using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Auth;

public class LoginDto
{
    /// <summary>
    /// Accepts either an email address or a username (students only).
    /// </summary>
    [Required]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;

    public string UserType { get; set; } = "Student"; // Student, Faculty, Admin
}
