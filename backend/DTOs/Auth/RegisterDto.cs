using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Auth;

public class RegisterDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string Password { get; set; } = string.Empty;

    [Required]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    public string LastName { get; set; } = string.Empty;

    /// <summary>
    /// Role: NormalStudent, MediaClub, SportsClub, EventManagement
    /// </summary>
    public string Role { get; set; } = "NormalStudent";

    public string? Department { get; set; }
    public string? PhoneNumber { get; set; }
}
