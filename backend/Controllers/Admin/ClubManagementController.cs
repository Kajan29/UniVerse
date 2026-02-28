using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;
using UniVerse.Api.Services.Admin;
using System.Security.Claims;

namespace UniVerse.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/clubs")]
[Authorize(Roles = "admin,superadmin")]
public class ClubManagementController : ControllerBase
{
    private readonly IClubManagementService _clubService;
    private readonly ILogger<ClubManagementController> _logger;

    public ClubManagementController(
        IClubManagementService clubService,
        ILogger<ClubManagementController> logger)
    {
        _clubService = clubService;
        _logger = logger;
    }

    // ============ CLUB INFORMATION ============

    /// <summary>
    /// Get all available clubs
    /// </summary>
    [HttpGet]
    public IActionResult GetAvailableClubs()
    {
        var clubs = Clubs.AllClubs.Select(c => new
        {
            clubType = c,
            displayName = Clubs.GetDisplayName(c)
        }).ToList();

        return Ok(clubs);
    }

    /// <summary>
    /// Get all available positions
    /// </summary>
    [HttpGet("positions")]
    public IActionResult GetAvailablePositions()
    {
        var positions = ClubPositions.ClubOnlyPositions.Select(p => new
        {
            position = p,
            displayName = ClubPositions.GetDisplayName(p),
            isHighPosition = ClubPositions.IsLeadershipPosition(p),
            badgeColor = GetPositionBadgeColor(p)
        }).ToList();

        return Ok(positions);
    }

    /// <summary>
    /// Get summary of all clubs with position holders
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetAllClubSummaries()
    {
        var result = await _clubService.GetAllClubSummariesAsync();
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    /// <summary>
    /// Get summary for a specific club
    /// </summary>
    [HttpGet("summary/{clubType}")]
    public async Task<IActionResult> GetClubSummary(string clubType)
    {
        var result = await _clubService.GetClubSummaryAsync(clubType);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    /// <summary>
    /// Get all position holders for a club
    /// </summary>
    [HttpGet("{clubType}/members")]
    public async Task<IActionResult> GetClubMembers(string clubType)
    {
        var result = await _clubService.GetClubPositionHoldersAsync(clubType);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    /// <summary>
    /// Get all high position holders across all clubs
    /// </summary>
    [HttpGet("high-position-holders")]
    public async Task<IActionResult> GetAllHighPositionHolders()
    {
        var result = await _clubService.GetAllHighPositionHoldersAsync();
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    /// <summary>
    /// Get available positions for a specific club
    /// </summary>
    [HttpGet("{clubType}/available-positions")]
    public async Task<IActionResult> GetAvailablePositionsForClub(string clubType)
    {
        if (!Clubs.IsValidClub(clubType))
            return BadRequest(new { message = "Invalid club type." });

        var summary = await _clubService.GetClubSummaryAsync(clubType);
        if (!summary.Success)
            return BadRequest(new { message = summary.Message });

        var positions = new List<AvailablePositionItem>
        {
            new()
            {
                Position = ClubPositions.President,
                DisplayName = "President",
                IsHighPosition = true,
                IsAvailable = summary.Data!.PresidentAvailable,
                CurrentHolderName = summary.Data.President?.FullName,
                BadgeColor = "#ef4444" // Red
            },
            new()
            {
                Position = ClubPositions.VicePresident,
                DisplayName = "Vice President",
                IsHighPosition = true,
                IsAvailable = summary.Data.VicePresidentAvailable,
                CurrentHolderName = summary.Data.VicePresident?.FullName,
                BadgeColor = "#f97316" // Orange
            },
            new()
            {
                Position = ClubPositions.Secretary,
                DisplayName = "Secretary",
                IsHighPosition = true,
                IsAvailable = summary.Data.SecretaryAvailable,
                CurrentHolderName = summary.Data.Secretary?.FullName,
                BadgeColor = "#3b82f6" // Blue
            },
            new()
            {
                Position = ClubPositions.Treasurer,
                DisplayName = "Treasurer",
                IsHighPosition = true,
                IsAvailable = summary.Data.TreasurerAvailable,
                CurrentHolderName = summary.Data.Treasurer?.FullName,
                BadgeColor = "#22c55e" // Green
            },
            new()
            {
                Position = ClubPositions.Member,
                DisplayName = "Member",
                IsHighPosition = false,
                IsAvailable = true,
                BadgeColor = "#6b7280" // Gray
            }
        };

        return Ok(new AvailablePositionsDto
        {
            ClubType = clubType,
            ClubName = Clubs.GetDisplayName(clubType),
            Positions = positions
        });
    }

    // ============ USER SEARCH ============

    /// <summary>
    /// Search users for club assignment
    /// </summary>
    [HttpGet("users/search")]
    public async Task<IActionResult> SearchUsers([FromQuery] string? q)
    {
        var result = await _clubService.SearchUsersForClubAssignmentAsync(q ?? "");
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    /// <summary>
    /// Get user club info
    /// </summary>
    [HttpGet("users/{userId}")]
    public async Task<IActionResult> GetUserClubInfo(int userId)
    {
        var result = await _clubService.GetUserClubInfoAsync(userId);
        if (!result.Success)
            return NotFound(new { message = result.Message });

        return Ok(result.Data);
    }

    // ============ POSITION ASSIGNMENT ============

    /// <summary>
    /// Validate position assignment before applying
    /// </summary>
    [HttpPost("validate-assignment")]
    public async Task<IActionResult> ValidatePositionAssignment([FromBody] AssignClubPositionDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid request data." });

        var result = await _clubService.ValidatePositionAssignmentAsync(dto.UserId, dto.ClubType, dto.Position);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    /// <summary>
    /// Assign a user to a club position
    /// </summary>
    [HttpPost("assign")]
    public async Task<IActionResult> AssignPosition([FromBody] AssignClubPositionDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid request data." });

        var adminId = GetAdminId();
        var result = await _clubService.AssignPositionAsync(dto, adminId);
        
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new
        {
            message = $"Successfully assigned {ClubPositions.GetDisplayName(dto.Position)} position in {Clubs.GetDisplayName(dto.ClubType)}.",
            membership = result.Data
        });
    }

    /// <summary>
    /// Update a membership position
    /// </summary>
    [HttpPut("memberships/{membershipId}/position")]
    public async Task<IActionResult> UpdatePosition(int membershipId, [FromBody] UpdateClubMembershipDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid request data." });

        var adminId = GetAdminId();
        var result = await _clubService.UpdatePositionAsync(membershipId, dto.Position, dto.ReplaceExisting, adminId);
        
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new
        {
            message = $"Position updated to {ClubPositions.GetDisplayName(dto.Position)}.",
            membership = result.Data
        });
    }

    /// <summary>
    /// Remove a membership
    /// </summary>
    [HttpDelete("memberships/{membershipId}")]
    public async Task<IActionResult> RemoveMembership(int membershipId)
    {
        var adminId = GetAdminId();
        var result = await _clubService.RemoveMembershipAsync(membershipId, adminId);
        
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    /// <summary>
    /// Fix duplicate high positions in sample data
    /// Demotes duplicates to Member, keeping the earliest assignment
    /// </summary>
    [HttpPost("fix-duplicates")]
    public async Task<IActionResult> FixDuplicateHighPositions()
    {
        var adminId = GetAdminId();
        var result = await _clubService.FixDuplicateHighPositionsAsync(adminId);
        
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    // ============ HELPERS ============

    private int GetAdminId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("userId");
        return int.Parse(claim?.Value ?? "0");
    }

    private static string GetPositionBadgeColor(string position) => position switch
    {
        ClubPositions.President => "#ef4444",      // Red
        ClubPositions.VicePresident => "#f97316",  // Orange
        ClubPositions.Secretary => "#3b82f6",      // Blue
        ClubPositions.Treasurer => "#22c55e",      // Green
        ClubPositions.Member => "#6b7280",         // Gray
        _ => "#6b7280"
    };
}
