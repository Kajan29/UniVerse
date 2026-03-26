using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.SportsCouncil;
using UniVerse.Api.Services.SportsCouncil;

namespace UniVerse.Api.Controllers.SportsCouncil;

[ApiController]
[Authorize]
public class SportsCouncilController : ControllerBase
{
    private readonly ISportsCouncilService _service;

    public SportsCouncilController(ISportsCouncilService service)
    {
        _service = service;
    }

    [HttpGet("api/users")]
    public async Task<IActionResult> GetUsers()
    {
        await EnsureCouncilMemberAsync();
        var users = await _service.GetUsersAsync();
        return Ok(users);
    }

    [HttpGet("api/dashboard-summary")]
    public async Task<IActionResult> GetDashboardSummary()
    {
        await EnsureCouncilMemberAsync();
        var summary = await _service.GetDashboardSummaryAsync();
        return Ok(summary);
    }

    [HttpPost("api/tasks")]
    public async Task<IActionResult> CreateTask([FromBody] CreateTaskDto dto)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var actorUserId = GetCurrentUserId();
        await _service.ResolveCouncilRoleAsync(actorUserId);
        var task = await _service.CreateTaskAsync(actorUserId, dto);
        return Ok(task);
    }

    [HttpGet("api/tasks")]
    public async Task<IActionResult> GetTasks()
    {
        await EnsureCouncilMemberAsync();
        var tasks = await _service.GetTasksAsync();
        return Ok(tasks);
    }

    [HttpPut("api/tasks/{id:int}/status")]
    public async Task<IActionResult> UpdateTaskStatus(int id, [FromBody] UpdateTaskStatusDto dto)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var actorUserId = GetCurrentUserId();
        await _service.ResolveCouncilRoleAsync(actorUserId);
        var result = await _service.UpdateTaskStatusAsync(actorUserId, id, dto);
        return Ok(result);
    }

    [HttpPost("api/points")]
    public async Task<IActionResult> AddPoints([FromBody] AddPointsDto dto)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var actorUserId = GetCurrentUserId();
        await _service.ResolveCouncilRoleAsync(actorUserId);
        var result = await _service.AddPointsAsync(actorUserId, dto);
        return Ok(result);
    }

    [HttpGet("api/points/{userId:int}")]
    public async Task<IActionResult> GetPointsForUser(int userId)
    {
        await EnsureCouncilMemberAsync();
        var result = await _service.GetPointsForUserAsync(userId);
        return Ok(result);
    }

    [HttpPost("api/attendance")]
    public async Task<IActionResult> AddAttendance([FromBody] CreateAttendanceDto dto)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var actorUserId = GetCurrentUserId();
        await _service.ResolveCouncilRoleAsync(actorUserId);
        var result = await _service.AddAttendanceAsync(actorUserId, dto);
        return Ok(result);
    }

    [HttpGet("api/attendance/{userId:int}")]
    public async Task<IActionResult> GetAttendance(int userId)
    {
        await EnsureCouncilMemberAsync();
        var result = await _service.GetAttendanceForUserAsync(userId);
        return Ok(result);
    }

    [HttpGet("api/bookings")]
    public async Task<IActionResult> GetBookings()
    {
        await EnsureCouncilMemberAsync();
        var result = await _service.GetBookingsAsync();
        return Ok(result);
    }

    [HttpPut("api/bookings/{id:int}/approve")]
    public async Task<IActionResult> ApproveBooking(int id, [FromBody] ApproveCouncilBookingDto dto)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var actorUserId = GetCurrentUserId();
        await _service.ResolveCouncilRoleAsync(actorUserId);
        var result = await _service.ApproveBookingAsync(actorUserId, id, dto);
        return Ok(new { message = result });
    }

    [HttpGet("api/leaderboard")]
    public async Task<IActionResult> GetLeaderboard()
    {
        await EnsureCouncilMemberAsync();
        var result = await _service.GetLeaderboardAsync();
        return Ok(result);
    }

    [HttpGet("api/reports")]
    public async Task<IActionResult> GetReports()
    {
        await EnsureCouncilMemberAsync();
        var result = await _service.GetReportsAsync();
        return Ok(result);
    }

    [HttpGet("api/activity-log")]
    public async Task<IActionResult> GetActivityLog([FromQuery] int count = 100)
    {
        await EnsureCouncilMemberAsync();
        var result = await _service.GetActivityLogAsync(count);
        return Ok(result);
    }

    [HttpGet("api/council/teams")]
    public async Task<IActionResult> GetTeams()
    {
        await EnsureCouncilMemberAsync();
        var result = await _service.GetTeamsAsync();
        return Ok(result);
    }

    [HttpGet("api/council/events")]
    public async Task<IActionResult> GetEvents()
    {
        await EnsureCouncilMemberAsync();
        var result = await _service.GetEventsAsync();
        return Ok(result);
    }

    private async Task EnsureCouncilMemberAsync()
    {
        var actorUserId = GetCurrentUserId();
        await _service.ResolveCouncilRoleAsync(actorUserId);
    }

    private int GetCurrentUserId()
    {
        var claimValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                         ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                         ?? User.FindFirst("sub")?.Value;

        if (string.IsNullOrWhiteSpace(claimValue) || !int.TryParse(claimValue, out var userId))
        {
            throw new UnauthorizedAccessException("Invalid user identity.");
        }

        return userId;
    }
}
