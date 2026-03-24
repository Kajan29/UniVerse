using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.HeroBuilder;
using UniVerse.Api.Models;
using UniVerse.Api.Services.HeroBuilder;

namespace UniVerse.Api.Controllers.HeroBuilder;

/// <summary>
/// API controller for Hero Layout management.
/// Provides CRUD operations for hero image customization layouts.
/// </summary>
[ApiController]
[Route("api/hero-layouts")]
public class HeroLayoutController : ControllerBase
{
    private readonly IHeroLayoutService _layoutService;
    private readonly AppDbContext _context;
    private readonly ILogger<HeroLayoutController> _logger;

    public HeroLayoutController(IHeroLayoutService layoutService, AppDbContext context, ILogger<HeroLayoutController> logger)
    {
        _layoutService = layoutService;
        _context = context;
        _logger = logger;
    }

    /// <summary>
    /// Get the currently published/active hero layout (public endpoint)
    /// </summary>
    [HttpGet("active")]
    [AllowAnonymous]
    public async Task<IActionResult> GetActiveLayout()
    {
        var layout = await _layoutService.GetActiveLayoutAsync();

        if (layout == null)
        {
            return NotFound(new { message = "No active layout found" });
        }

        return Ok(layout);
    }

    /// <summary>
    /// Get all hero layouts with pagination and filtering
    /// </summary>
    [HttpGet]
    [Authorize]
    public async Task<IActionResult> GetAllLayouts([FromQuery] HeroLayoutQueryParams queryParams)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to view hero layouts." });
        }

        var result = await _layoutService.GetAllLayoutsAsync(queryParams);
        return Ok(result);
    }

    /// <summary>
    /// Get a specific hero layout by ID
    /// </summary>
    [HttpGet("{id:int}")]
    [Authorize]
    public async Task<IActionResult> GetLayoutById(int id)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to view hero layouts." });
        }

        var layout = await _layoutService.GetLayoutByIdAsync(id);

        if (layout == null)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        return Ok(layout);
    }

    /// <summary>
    /// Create a new hero layout
    /// </summary>
    [HttpPost]
    [Authorize]
    public async Task<IActionResult> CreateLayout([FromBody] SaveHeroLayoutRequest request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to create hero layouts." });
        }

        var adminId = GetCurrentAdminId();

        try
        {
            var layout = await _layoutService.CreateLayoutAsync(request, adminId);
            _logger.LogInformation("Layout created: {LayoutId} by actor {ActorId}", layout.Id, GetActorId());
            return CreatedAtAction(nameof(GetLayoutById), new { id = layout.Id }, layout);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating hero layout");
            return StatusCode(500, new { message = "An error occurred while creating the layout" });
        }
    }

    /// <summary>
    /// Update an existing hero layout
    /// </summary>
    [HttpPut("{id:int}")]
    [Authorize]
    public async Task<IActionResult> UpdateLayout(int id, [FromBody] SaveHeroLayoutRequest request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to update hero layouts." });
        }

        var adminId = GetCurrentAdminId();

        try
        {
            var layout = await _layoutService.UpdateLayoutAsync(id, request, adminId);
            return Ok(layout);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating hero layout {LayoutId}", id);
            return StatusCode(500, new { message = "An error occurred while updating the layout" });
        }
    }

    /// <summary>
    /// Delete a hero layout (soft delete)
    /// </summary>
    [HttpDelete("{id:int}")]
    [Authorize]
    public async Task<IActionResult> DeleteLayout(int id)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to delete hero layouts." });
        }

        var success = await _layoutService.DeleteLayoutAsync(id);

        if (!success)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        _logger.LogInformation("Layout deleted: {LayoutId}", id);
        return NoContent();
    }

    /// <summary>
    /// Duplicate an existing hero layout
    /// </summary>
    [HttpPost("{id:int}/duplicate")]
    [Authorize]
    public async Task<IActionResult> DuplicateLayout(int id, [FromBody] DuplicateLayoutRequest? request)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to duplicate hero layouts." });
        }

        var adminId = GetCurrentAdminId();

        var duplicate = await _layoutService.DuplicateLayoutAsync(id, request, adminId);

        if (duplicate == null)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        _logger.LogInformation("Layout duplicated: {OriginalId} -> {NewId}", id, duplicate.Id);
        return CreatedAtAction(nameof(GetLayoutById), new { id = duplicate.Id }, duplicate);
    }

    /// <summary>
    /// Publish a layout (make it the active hero layout)
    /// </summary>
    [HttpPost("{id:int}/publish")]
    [Authorize]
    public async Task<IActionResult> PublishLayout(int id)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to publish hero layouts." });
        }

        var success = await _layoutService.PublishLayoutAsync(id);

        if (!success)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        _logger.LogInformation("Layout published: {LayoutId}", id);
        return Ok(new { message = "Layout published successfully" });
    }

    /// <summary>
    /// Unpublish a layout
    /// </summary>
    [HttpPost("{id:int}/unpublish")]
    [Authorize]
    public async Task<IActionResult> UnpublishLayout(int id)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to unpublish hero layouts." });
        }

        var success = await _layoutService.UnpublishLayoutAsync(id);

        if (!success)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        _logger.LogInformation("Layout unpublished: {LayoutId}", id);
        return Ok(new { message = "Layout unpublished successfully" });
    }

    /// <summary>
    /// Get the current admin ID from JWT claims
    /// </summary>
    private int? GetCurrentAdminId()
    {
        if (!IsAdminActor())
        {
            return null;
        }

        var claimValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                         ?? User.FindFirst("sub")?.Value
                         ?? User.FindFirst("id")?.Value;

        if (int.TryParse(claimValue, out var adminId))
        {
            return adminId;
        }

        return null;
    }

    private int GetActorId()
    {
        var claimValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                         ?? User.FindFirst("sub")?.Value
                         ?? User.FindFirst("id")?.Value;

        return int.TryParse(claimValue, out var actorId) ? actorId : 0;
    }

    private string GetActorType()
    {
        return User.FindFirst("userType")?.Value ?? string.Empty;
    }

    private bool IsAdminActor()
    {
        var actorType = GetActorType();
        if (string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        return User.IsInRole("admin") || User.IsInRole("superadmin");
    }

    private async Task<bool> CanManageHeroLayoutsAsync()
    {
        var actorId = GetActorId();
        if (actorId <= 0)
        {
            return false;
        }

        if (IsAdminActor())
        {
            return true;
        }

        var actorType = GetActorType();
        if (!string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        return await _context.ClubMemberships.AsNoTracking().AnyAsync(m =>
            m.UserId == actorId
            && m.ClubType == Clubs.MediaClub
            && m.IsActive);
    }
}
