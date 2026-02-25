// TODO: Implement RegisterDto
using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Auth;

public class RegisterDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string Password { get; set; } = string.Empty;

    [Required]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    public string LastName { get; set; } = string.Empty;

    public string UserType { get; set; } = "Student";
    
    public int? DepartmentId { get; set; }
}
