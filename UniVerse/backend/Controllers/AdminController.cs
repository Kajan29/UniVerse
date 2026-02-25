// TODO: Implement AdminController - Admin management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    // TODO: Inject services

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        // TODO: Implement dashboard stats
        throw new NotImplementedException();
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetAllUsers()
    {
        // TODO: Implement get all users
        throw new NotImplementedException();
    }

    [HttpPost("users/approve/{id}")]
    public async Task<IActionResult> ApproveUser(int id)
    {
        // TODO: Implement user approval
        throw new NotImplementedException();
    }

    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        // TODO: Implement user deletion
        throw new NotImplementedException();
    }
}
