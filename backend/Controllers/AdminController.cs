using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Services.Admin;
using UniVerse.Api.Repositories;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin,superadmin")]
public class AdminController : ControllerBase
{
    private readonly IUserManagementService _userMgmt;
    private readonly ActivityLogRepository _activityLogRepo;

    public AdminController(IUserManagementService userMgmt, ActivityLogRepository activityLogRepo)
    {
        _userMgmt = userMgmt;
        _activityLogRepo = activityLogRepo;
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var result = await _userMgmt.GetDashboardStatsAsync();
        return Ok(result.Data);
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetAllUsers()
    {
        var result = await _userMgmt.GetAllUsersAsync();
        return Ok(result.Data);
    }

    [HttpGet("users/{userType}/{id}")]
    public async Task<IActionResult> GetUser(string userType, int id)
    {
        var result = await _userMgmt.GetUserByIdAsync(id, userType);
        if (!result.Success)
            return NotFound(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpPost("students")]
    public async Task<IActionResult> CreateStudent([FromBody] AdminCreateStudentDto dto)
    {
        var adminId = GetAdminId();
        var result = await _userMgmt.CreateStudentAsync(dto, adminId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpPost("students/bulk-import/preview")]
    public async Task<IActionResult> PreviewBulkImport(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file uploaded." });

        using var stream = file.OpenReadStream();
        var result = await _userMgmt.PreviewBulkImportAsync(stream, file.FileName);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpPost("students/bulk-import")]
    public async Task<IActionResult> BulkImportStudents(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file uploaded." });

        var adminId = GetAdminId();
        using var stream = file.OpenReadStream();
        var result = await _userMgmt.BulkImportStudentsAsync(stream, file.FileName, adminId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpPost("users/{userType}/{id}/deactivate")]
    public async Task<IActionResult> DeactivateUser(string userType, int id)
    {
        var result = await _userMgmt.DeactivateUserAsync(id, userType, GetAdminId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpPost("users/{userType}/{id}/activate")]
    public async Task<IActionResult> ActivateUser(string userType, int id)
    {
        var result = await _userMgmt.ActivateUserAsync(id, userType, GetAdminId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpDelete("users/{userType}/{id}")]
    public async Task<IActionResult> DeleteUser(string userType, int id)
    {
        var result = await _userMgmt.DeleteUserAsync(id, userType, GetAdminId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpGet("activity-logs")]
    public async Task<IActionResult> GetActivityLogs([FromQuery] int count = 50)
    {
        var logs = await _activityLogRepo.GetRecentAsync(count);
        return Ok(logs);
    }

    private int GetAdminId()
    {
        var sub = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                  ?? User.FindFirst("sub")?.Value;
        return int.TryParse(sub, out var id) ? id : 0;
    }
}
