using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Media;
using UniVerse.Api.Models;
using UniVerse.Api.Services.Media;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/media")]
public class MediaMembersController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IMediaMemberService _mediaMemberService;

    public MediaMembersController(AppDbContext context, IMediaMemberService mediaMemberService)
    {
        _context = context;
        _mediaMemberService = mediaMemberService;
    }

    [Authorize]
    [HttpGet("members")]
    public async Task<IActionResult> GetMembers()
    {
        var allowed = await EnsureMediaLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _mediaMemberService.GetClubMembersAsync();
        return Ok(result.Data);
    }

    [Authorize]
    [HttpGet("users/search")]
    public async Task<IActionResult> SearchUsers([FromQuery] string? q)
    {
        var allowed = await EnsureMediaLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _mediaMemberService.SearchUsersAsync(q ?? string.Empty);
        return Ok(result.Data);
    }

    [Authorize]
    [HttpGet("member-requests")]
    public async Task<IActionResult> GetPendingRequests()
    {
        var allowed = await EnsureMediaLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _mediaMemberService.GetPendingMemberRequestsAsync();
        return Ok(result.Data);
    }

    [Authorize]
    [HttpPost("member-requests")]
    public async Task<IActionResult> CreateRequest([FromBody] CreateMediaMemberRequestDto dto)
    {
        var allowed = await EnsureMediaLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid member request data." });

        var result = await _mediaMemberService.CreateMemberRequestAsync(dto, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    [Authorize]
    [HttpPost("member-requests/{id:int}/review")]
    public async Task<IActionResult> ReviewRequest(int id, [FromBody] ReviewMediaMemberRequestDto dto)
    {
        var allowed = await EnsureMediaLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _mediaMemberService.ReviewMemberRequestAsync(id, dto.Approve, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [Authorize]
    [HttpGet("members/summary")]
    public async Task<IActionResult> GetMemberSummary()
    {
        var allowed = await EnsureMediaLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _mediaMemberService.GetMemberSummaryAsync();
        return Ok(result.Data);
    }

    [Authorize]
    [HttpPut("members/{membershipId:int}/position")]
    public async Task<IActionResult> UpdateMemberPosition(int membershipId, [FromBody] UpdateMediaMemberPositionDto dto)
    {
        var allowed = await EnsureMediaLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid request data." });

        var result = await _mediaMemberService.UpdateMemberPositionAsync(membershipId, dto.Position, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = $"Position updated to {dto.Position}.", membership = result.Data });
    }

    [Authorize]
    [HttpDelete("members/{membershipId:int}")]
    public async Task<IActionResult> RemoveMember(int membershipId)
    {
        var allowed = await EnsureMediaLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _mediaMemberService.RemoveMemberAsync(membershipId, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    /// <summary>
    /// Public endpoint for students to request to join the Media Club
    /// </summary>
    [Authorize]
    [HttpPost("join-request")]
    public async Task<IActionResult> StudentJoinRequest([FromBody] StudentJoinMediaClubRequestDto dto)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid token." });

        var result = await _mediaMemberService.StudentRequestToJoinAsync(userId, dto.Reason);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = "Your request to join the Media Club has been submitted.", data = result.Data });
    }

    /// <summary>
    /// Public endpoint to check if current user has a pending join request or is already a member
    /// </summary>
    [Authorize]
    [HttpGet("membership-status")]
    public async Task<IActionResult> GetMembershipStatus()
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid token." });

        var isMember = await _context.ClubMemberships.AsNoTracking()
            .AnyAsync(m => m.UserId == userId && m.ClubType == Clubs.MediaClub && m.IsActive);

        var hasPending = await _context.MediaMemberRequests.AsNoTracking()
            .AnyAsync(r => r.UserId == userId && r.Status == MediaMemberRequestStatus.Pending);

        return Ok(new { isMember, hasPendingRequest = hasPending });
    }

    private int GetUserId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue(ClaimTypes.Name) ?? User.FindFirstValue("sub");
        return int.TryParse(sub, out var id) ? id : 0;
    }

    private string GetActorType()
    {
        return User.FindFirstValue("userType") ?? string.Empty;
    }

    private async Task<IActionResult?> EnsureMediaLeaderOrAdminAsync()
    {
        var actorType = GetActorType();
        var actorId = GetUserId();

        if (actorId <= 0 || string.IsNullOrWhiteSpace(actorType))
            return Unauthorized(new { message = "Authentication required." });

        if (string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
            return null;

        if (!string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Access denied." });

        var isMediaMember = await _context.ClubMemberships.AsNoTracking().AnyAsync(m =>
            m.UserId == actorId &&
            m.ClubType == Clubs.MediaClub &&
            m.IsActive);

        if (!isMediaMember)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You must be a Media Club member to access this." });

        return null;
    }
}
