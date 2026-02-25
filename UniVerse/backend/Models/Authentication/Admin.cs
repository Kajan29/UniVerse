// TODO: Implement Admin model
namespace UniVerse.Api.Models.Authentication;

public class Admin : BaseUser
{
    public string Department { get; set; } = string.Empty;
    public string Role { get; set; } = "admin"; // superadmin, admin
    public string? AccessLevel { get; set; }
}
