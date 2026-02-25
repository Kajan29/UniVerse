// TODO: Implement LoginDto
using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Auth;

public class LoginDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;

    public string UserType { get; set; } = "Student"; // Student, Faculty, Admin
}
