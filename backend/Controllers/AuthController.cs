// TODO: Implement AuthController - Authentication endpoints
using Microsoft.AspNetCore.Mvc;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    // TODO: Inject IAuthService

    [HttpPost("login")]
    public async Task<IActionResult> Login()
    {
        // TODO: Implement login
        throw new NotImplementedException();
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register()
    {
        // TODO: Implement registration
        throw new NotImplementedException();
    }

    [HttpPost("refresh-token")]
    public async Task<IActionResult> RefreshToken()
    {
        // TODO: Implement token refresh
        throw new NotImplementedException();
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        // TODO: Implement logout
        throw new NotImplementedException();
    }

    [HttpPost("verify-email")]
    public async Task<IActionResult> VerifyEmail()
    {
        // TODO: Implement email verification
        throw new NotImplementedException();
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword()
    {
        // TODO: Implement forgot password
        throw new NotImplementedException();
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword()
    {
        // TODO: Implement password reset
        throw new NotImplementedException();
    }
}
