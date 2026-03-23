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
[Route("api/media/gallery")]
public class MediaGalleryController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IMediaGalleryService _mediaGalleryService;

    public MediaGalleryController(AppDbContext context, IMediaGalleryService mediaGalleryService)
    {
        _context = context;
        _mediaGalleryService = mediaGalleryService;
    }

    [HttpGet]
    public async Task<IActionResult> GetGalleryImages([FromQuery] bool includeAll = false, [FromQuery] string? category = null, [FromQuery] string? search = null, CancellationToken cancellationToken = default)
    {
        var includeUnapproved = false;

        if (includeAll)
        {
            if (!User.Identity?.IsAuthenticated ?? true)
            {
                return Unauthorized(new { message = "Authentication is required to fetch full gallery data." });
            }

            var canManage = await CanManageMediaGalleryAsync(cancellationToken);
            if (!canManage)
            {
                return Forbid();
            }

            includeUnapproved = true;
        }

        var images = await _mediaGalleryService.GetGalleryImagesAsync(includeUnapproved, category, search, cancellationToken);
        return Ok(new { message = "Gallery images fetched successfully.", data = images });
    }

    [Authorize]
    [HttpPost]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> UploadGalleryImage([FromForm] UploadGalleryImageDto dto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
            return BadRequest(new { message = "Validation failed.", errors });
        }

        if (!await CanManageMediaGalleryAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to upload gallery images." });
        }

        try
        {
            var actorId = GetActorId();
            var actorType = GetActorType();
            if (actorId <= 0 || string.IsNullOrWhiteSpace(actorType))
            {
                return Unauthorized(new { message = "Invalid token claims." });
            }

            var image = await _mediaGalleryService.UploadGalleryImageAsync(dto, actorId, actorType, cancellationToken);
            return Ok(new { message = "Image uploaded successfully.", data = image });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteGalleryImage([FromRoute] int id, CancellationToken cancellationToken = default)
    {
        if (!await CanManageMediaGalleryAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to delete gallery images." });
        }

        try
        {
            var deleted = await _mediaGalleryService.DeleteGalleryImageAsync(id, cancellationToken);
            if (!deleted)
            {
                return NotFound(new { message = "Gallery image not found." });
            }

            return Ok(new { message = "Image deleted successfully." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    private int GetActorId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue(ClaimTypes.Name) ?? User.FindFirstValue("sub");
        return int.TryParse(sub, out var id) ? id : 0;
    }

    private string GetActorType()
    {
        return User.FindFirstValue("userType") ?? string.Empty;
    }

    private async Task<bool> CanManageMediaGalleryAsync(CancellationToken cancellationToken)
    {
        var actorType = GetActorType();
        var actorId = GetActorId();

        if (actorId <= 0 || string.IsNullOrWhiteSpace(actorType))
        {
            return false;
        }

        if (string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        if (!string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        return await _context.ClubMemberships.AsNoTracking().AnyAsync(m =>
            m.UserId == actorId &&
            m.ClubType == Clubs.MediaClub &&
            m.IsActive,
            cancellationToken);
    }
}
