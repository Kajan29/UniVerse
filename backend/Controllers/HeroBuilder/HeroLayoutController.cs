using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.HeroBuilder;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.Models;
using UniVerse.Api.Services.HeroBuilder;
using UniVerse.Api.Services.Notifications;

namespace UniVerse.Api.Controllers.HeroBuilder;

/// <summary>
/// API controller for Hero Layout management.
/// </summary>
[ApiController]
[Route("api/hero-layouts")]
public class HeroLayoutController : ControllerBase
{
    private readonly IHeroLayoutService _layoutService;
    private readonly AppDbContext _context;
    private readonly INotificationService _notificationService;
    private readonly ILogger<HeroLayoutController> _logger;

    public HeroLayoutController(
        IHeroLayoutService layoutService,
        AppDbContext context,
        INotificationService notificationService,
        ILogger<HeroLayoutController> logger)
    {
        _layoutService = layoutService;
        _context = context;
        _notificationService = notificationService;
        _logger = logger;
    }

    [HttpGet("active")]
    [AllowAnonymous]
    public async Task<IActionResult> GetActiveLayout()
    {
        var layout = await _layoutService.GetActiveLayoutAsync();
        return Ok(layout);
    }

    [HttpGet("display-config")]
    [AllowAnonymous]
    public async Task<IActionResult> GetDisplayConfig()
    {
        var settings = await _context.SystemSettings
            .AsNoTracking()
            .Where(setting => setting.SettingKey == "useDefaultHeroImage" || setting.SettingKey == "defaultHeroImageUrl")
            .ToListAsync();

        var response = new HeroDisplayConfigResponse();

        foreach (var setting in settings)
        {
            if (setting.SettingKey == "useDefaultHeroImage")
            {
                response.UseDefaultHeroImage = setting.SettingValue == "true";
            }
            else if (setting.SettingKey == "defaultHeroImageUrl" && !string.IsNullOrWhiteSpace(setting.SettingValue))
            {
                response.DefaultHeroImageUrl = setting.SettingValue;
            }
        }

        return Ok(response);
    }

    [HttpGet("notifications")]
    [Authorize]
    public async Task<IActionResult> GetNotifications()
    {
        var actorId = GetActorId();
        var actorType = GetActorType();

        if (actorId <= 0 || string.IsNullOrWhiteSpace(actorType))
        {
            return Unauthorized(new { message = "Invalid token claims." });
        }

        if (!await CanViewHeroNotificationsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to view hero notifications." });
        }

        var result = await _layoutService.GetNotificationsAsync(actorId, actorType);
        return Ok(result);
    }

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

    [HttpGet("{id:int}")]
    [Authorize]
    public async Task<IActionResult> GetLayoutById(int id)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to view hero layouts." });
        }

        var layout = await _layoutService.GetLayoutByIdAsync(id);
        return layout == null
            ? NotFound(new { message = $"Layout with ID {id} not found" })
            : Ok(layout);
    }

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

        try
        {
            var actorId = GetActorId();
            var actorType = GetActorType();
            var layout = await _layoutService.CreateLayoutAsync(request, actorId, actorType);
            _logger.LogInformation("Layout created: {LayoutId} by actor {ActorId}", layout.Id, actorId);
            return CreatedAtAction(nameof(GetLayoutById), new { id = layout.Id }, layout);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating hero layout");
            return StatusCode(500, new { message = "An error occurred while creating the layout" });
        }
    }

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

        try
        {
            var layout = await _layoutService.UpdateLayoutAsync(id, request, GetActorId(), GetActorType());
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

    [HttpPost("{id:int}/duplicate")]
    [Authorize]
    public async Task<IActionResult> DuplicateLayout(int id, [FromBody] DuplicateLayoutRequest? request)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to duplicate hero layouts." });
        }

        var duplicate = await _layoutService.DuplicateLayoutAsync(id, request, GetActorId(), GetActorType());
        if (duplicate == null)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        _logger.LogInformation("Layout duplicated: {OriginalId} -> {NewId}", id, duplicate.Id);
        return CreatedAtAction(nameof(GetLayoutById), new { id = duplicate.Id }, duplicate);
    }

    [HttpPost("{id:int}/submit-for-approval")]
    [Authorize]
    public async Task<IActionResult> SubmitForApproval(int id)
    {
        if (!await CanManageHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to submit hero layouts." });
        }

        var actorId = GetActorId();
        var actorType = GetActorType();
        if (actorId <= 0 || !string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Only Media Club members can submit hero images for approval." });
        }

        var layout = await _layoutService.SubmitLayoutForApprovalAsync(id, actorId);
        if (layout == null)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        await _notificationService.NotifyAdminsAsync(new NotificationMessageDto
        {
            Type = "hero-layout-submitted",
            Title = "Hero image approval requested",
            Message = $"\"{layout.Name}\" was submitted by {layout.CreatedByUserName ?? "Media Club"} for homepage approval.",
            Data = new { layoutId = layout.Id }
        });

        return Ok(new { message = "Hero image submitted for admin approval.", data = layout });
    }

    [HttpPost("{id:int}/approve")]
    [Authorize]
    public async Task<IActionResult> ApproveLayout(int id, [FromBody] ReviewHeroLayoutRequest request)
    {
        if (!await CanReviewHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to approve hero layouts." });
        }

        var adminId = GetActorId();
        var layout = await _layoutService.ApproveLayoutAsync(id, request, adminId);
        if (layout == null)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        if (layout.CreatedByUserId.HasValue)
        {
            await _notificationService.NotifyUserAsync(layout.CreatedByUserId.Value, new NotificationMessageDto
            {
                Type = "hero-layout-approved",
                Title = request.PublishImmediately && layout.IsPublished ? "Hero image published" : "Hero image approved",
                Message = request.PublishImmediately
                    ? $"\"{layout.Name}\" is now live on the homepage."
                    : $"\"{layout.Name}\" was approved by an admin.",
                Data = new { layoutId = layout.Id }
            });
        }

        if (layout.IsPublished)
        {
            await NotifyMediaMembersAsync(new NotificationMessageDto
            {
                Type = "hero-layout-live",
                Title = "New homepage hero published",
                Message = $"\"{layout.Name}\" is now live on the main page.",
                Data = new { layoutId = layout.Id }
            });
        }

        return Ok(new { message = "Hero layout approved successfully.", data = layout });
    }

    [HttpPost("{id:int}/reject")]
    [Authorize]
    public async Task<IActionResult> RejectLayout(int id, [FromBody] ReviewHeroLayoutRequest request)
    {
        if (!await CanReviewHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to reject hero layouts." });
        }

        var adminId = GetActorId();
        var layout = await _layoutService.RejectLayoutAsync(id, request, adminId);
        if (layout == null)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        if (layout.CreatedByUserId.HasValue)
        {
            await _notificationService.NotifyUserAsync(layout.CreatedByUserId.Value, new NotificationMessageDto
            {
                Type = "hero-layout-rejected",
                Title = "Hero image needs updates",
                Message = $"\"{layout.Name}\" was rejected. Review the admin notes and update it.",
                Data = new { layoutId = layout.Id }
            });
        }

        return Ok(new { message = "Hero layout rejected successfully.", data = layout });
    }

    [HttpPost("{id:int}/publish")]
    [Authorize]
    public async Task<IActionResult> PublishLayout(int id)
    {
        if (!await CanReviewHeroLayoutsAsync())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to publish hero layouts." });
        }

        var existingLayout = await _layoutService.GetLayoutByIdAsync(id);
        if (existingLayout == null)
        {
            return NotFound(new { message = $"Layout with ID {id} not found" });
        }

        try
        {
            if (!string.Equals(existingLayout.ApprovalStatus, HeroApprovalStatuses.Approved, StringComparison.OrdinalIgnoreCase))
            {
                await _layoutService.ApproveLayoutAsync(id, new ReviewHeroLayoutRequest
                {
                    ReviewNotes = "Auto-approved during publish action.",
                    PublishImmediately = true
                }, GetActorId());
            }
            else
            {
                var success = await _layoutService.PublishLayoutAsync(id);
                if (!success)
                {
                    return NotFound(new { message = $"Layout with ID {id} not found" });
                }
            }
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }

        var layout = await _layoutService.GetLayoutByIdAsync(id);
        if (layout != null)
        {
            if (layout.CreatedByUserId.HasValue)
            {
                await _notificationService.NotifyUserAsync(layout.CreatedByUserId.Value, new NotificationMessageDto
                {
                    Type = "hero-layout-live",
                    Title = "Hero image is live",
                    Message = $"\"{layout.Name}\" is now published on the main page.",
                    Data = new { layoutId = layout.Id }
                });
            }

            await NotifyMediaMembersAsync(new NotificationMessageDto
            {
                Type = "hero-layout-live",
                Title = "New homepage hero published",
                Message = $"\"{layout.Name}\" is now live on the main page.",
                Data = new { layoutId = layout.Id }
            });
        }

        _logger.LogInformation("Layout published: {LayoutId}", id);
        return Ok(new { message = "Layout published successfully" });
    }

    [HttpPost("{id:int}/unpublish")]
    [Authorize]
    public async Task<IActionResult> UnpublishLayout(int id)
    {
        if (!await CanReviewHeroLayoutsAsync())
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
            && m.IsActive
            && (m.Position == ClubPositions.President
                || m.Position == ClubPositions.VicePresident
                || m.Position == ClubPositions.Secretary
                || m.Position == ClubPositions.Treasurer));
    }

    private async Task<bool> CanViewHeroNotificationsAsync()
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

    private Task<bool> CanReviewHeroLayoutsAsync()
    {
        return Task.FromResult(IsAdminActor());
    }

    private async Task NotifyMediaMembersAsync(NotificationMessageDto notification)
    {
        var mediaMemberIds = await _context.ClubMemberships
            .AsNoTracking()
            .Where(m => m.ClubType == Clubs.MediaClub && m.IsActive)
            .Select(m => m.UserId)
            .Distinct()
            .ToListAsync();

        foreach (var memberId in mediaMemberIds)
        {
            await _notificationService.NotifyUserAsync(memberId, notification);
        }
    }
}
