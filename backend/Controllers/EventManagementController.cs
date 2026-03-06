using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.EventManagement;
using UniVerse.Api.Models;
using UniVerse.Api.Services.EventManagement;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/event-management")]
[Authorize]
public class EventManagementController : ControllerBase
{
    private readonly IEventManagementService _service;
    private readonly AppDbContext _context;

    public EventManagementController(IEventManagementService service, AppDbContext context)
    {
        _service = service;
        _context = context;
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetDashboardStatsAsync();
        return Ok(result.Data);
    }

    [HttpGet("functions")]
    public async Task<IActionResult> GetFunctions()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetFunctionsAsync();
        return Ok(result.Data);
    }

    [HttpGet("functions/{id:int}")]
    public async Task<IActionResult> GetFunction(int id)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetFunctionAsync(id);
        if (!result.Success)
            return NotFound(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpPost("functions")]
    public async Task<IActionResult> CreateFunction([FromBody] CreateEventFunctionDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid function data." });

        var userId = GetUserId();
        var result = await _service.CreateFunctionAsync(dto, userId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpGet("members")]
    public async Task<IActionResult> GetMembers()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetClubMembersAsync();
        return Ok(result.Data);
    }

    [HttpGet("users/search")]
    public async Task<IActionResult> SearchUsers([FromQuery] string? q)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.SearchUsersAsync(q ?? string.Empty);
        return Ok(result.Data);
    }

    [HttpGet("member-requests")]
    public async Task<IActionResult> GetPendingRequests()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetPendingMemberRequestsAsync();
        return Ok(result.Data);
    }

    [HttpPost("member-requests")]
    public async Task<IActionResult> CreateRequest([FromBody] CreateEventMemberRequestDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid member request data." });

        var result = await _service.CreateMemberRequestAsync(dto, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpPost("member-requests/{id:int}/review")]
    public async Task<IActionResult> ReviewRequest(int id, [FromBody] ReviewEventMemberRequestDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.ReviewMemberRequestAsync(id, dto.Approve, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [HttpGet("members/summary")]
    public async Task<IActionResult> GetMemberSummary()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetMemberSummaryAsync();
        return Ok(result.Data);
    }

    [HttpPut("members/{membershipId:int}/position")]
    public async Task<IActionResult> UpdateMemberPosition(int membershipId, [FromBody] UpdateEventMemberPositionDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid request data." });

        var result = await _service.UpdateMemberPositionAsync(membershipId, dto.Position, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = $"Position updated to {dto.Position}.", membership = result.Data });
    }

    [HttpDelete("members/{membershipId:int}")]
    public async Task<IActionResult> RemoveMember(int membershipId)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.RemoveMemberAsync(membershipId, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    private int GetUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("userId");
        return int.TryParse(claim?.Value, out var id) ? id : 0;
    }

    private bool IsAdminRole()
    {
        return User.IsInRole("admin") || User.IsInRole("superadmin");
    }

    private async Task<IActionResult?> EnsureEventLeaderOrAdminAsync()
    {
        if (IsAdminRole())
            return null;

        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        // Check if user has Event Management leadership position
        // Inline the leadership check to avoid EF translation issues
        var canAccess = await _context.ClubMemberships.AnyAsync(m =>
            m.UserId == userId &&
            m.IsActive &&
            m.ClubType == Clubs.EventManagement &&
            (m.Position == ClubPositions.President || 
             m.Position == ClubPositions.VicePresident || 
             m.Position == ClubPositions.Secretary || 
             m.Position == ClubPositions.Treasurer));

        if (!canAccess)
            return Forbid();

        return null;
    }
}
