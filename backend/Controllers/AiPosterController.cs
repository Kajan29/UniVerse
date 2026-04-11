using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Media;
using UniVerse.Api.Models;
using UniVerse.Api.Services.Media;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api")]
[Authorize]
public class AiPosterController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IAiPosterGenerationService _posterGenerationService;
    private readonly ICloudinaryMediaService _cloudinaryMediaService;
    private readonly ILogger<AiPosterController> _logger;

    public AiPosterController(
        AppDbContext context,
        IAiPosterGenerationService posterGenerationService,
        ICloudinaryMediaService cloudinaryMediaService,
        ILogger<AiPosterController> logger)
    {
        _context = context;
        _posterGenerationService = posterGenerationService;
        _cloudinaryMediaService = cloudinaryMediaService;
        _logger = logger;
    }

    [HttpPost("ai/generate-poster")]
    public async Task<IActionResult> GeneratePoster([FromBody] GeneratePosterRequest request, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        if (!await CanManagePosterDesignsAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to generate posters." });
        }

        var result = await _posterGenerationService.GeneratePosterAsync(request, cancellationToken);
        return Ok(new { message = "Poster generated successfully.", data = result });
    }

    [HttpPost("design/save")]
    [RequestSizeLimit(25 * 1024 * 1024)] // Allow larger body for base64 image
    public async Task<IActionResult> SaveDesign([FromBody] SavePosterDesignRequest request, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        if (!await CanManagePosterDesignsAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to save posters." });
        }

        var actorId = GetActorId();
        var actorType = GetActorType();

        var existingDesign = request.DesignId.HasValue
            ? await _context.Set<AiPosterDesign>().FirstOrDefaultAsync(d => d.Id == request.DesignId.Value, cancellationToken)
            : null;

        if (request.DesignId.HasValue && existingDesign == null)
        {
            return NotFound(new { message = "Design not found." });
        }

        // If base64 image is provided, upload it via backend Cloudinary service
        string? finalImageUrl = request.ImageUrl;
        var previousImageUrl = existingDesign?.ImageUrl;

        if (existingDesign != null && string.IsNullOrWhiteSpace(finalImageUrl) && string.IsNullOrWhiteSpace(request.ImageBase64))
        {
            finalImageUrl = existingDesign.ImageUrl;
        }

        if (!string.IsNullOrEmpty(request.ImageBase64))
        {
            try
            {
                var uploadResult = await _cloudinaryMediaService.UploadBase64ImageAsync(request.ImageBase64, cancellationToken);
                finalImageUrl = uploadResult.SecureUrl;

                if (string.IsNullOrWhiteSpace(finalImageUrl))
                {
                    throw new InvalidOperationException("Cloudinary upload did not return a secure URL.");
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to upload base64 poster image to Cloudinary.");
                return StatusCode(StatusCodes.Status500InternalServerError, new
                {
                    message = $"Failed to upload image to the media vault. {ex.Message}"
                });
            }
        }

        if (existingDesign != null)
        {
            existingDesign.DesignJson = JsonSerializer.Serialize(request.Design);
            existingDesign.Prompt = request.Prompt;
            existingDesign.Template = request.Template ?? request.Design.Template;
            existingDesign.Style = request.Style ?? request.Design.Style;
            existingDesign.ImageUrl = finalImageUrl;
            existingDesign.UpdatedAtUtc = DateTime.UtcNow;

            await _context.SaveChangesAsync(cancellationToken);

            if (!string.IsNullOrWhiteSpace(previousImageUrl)
                && !string.Equals(previousImageUrl, finalImageUrl, StringComparison.OrdinalIgnoreCase))
            {
                await TryDeleteCloudinaryImageByUrlAsync(previousImageUrl, cancellationToken);
            }

            return Ok(new
            {
                message = "Design updated successfully.",
                data = new
                {
                    id = existingDesign.Id,
                    createdAt = existingDesign.CreatedAtUtc,
                    imageUrl = existingDesign.ImageUrl
                }
            });
        }

        var design = new AiPosterDesign
        {
            DesignJson = JsonSerializer.Serialize(request.Design),
            Prompt = request.Prompt,
            Template = request.Template ?? request.Design.Template,
            Style = request.Style ?? request.Design.Style,
            ImageUrl = finalImageUrl,
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow,
            CreatedByAdminId = string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase) ? actorId : null,
            CreatedByUserId = string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase) ? actorId : null
        };

        _context.Set<AiPosterDesign>().Add(design);
        await _context.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            message = "Design saved successfully.",
            data = new
            {
                id = design.Id,
                createdAt = design.CreatedAtUtc,
                imageUrl = design.ImageUrl
            }
        });
    }

    [HttpGet("design/{id:int}")]
    public async Task<IActionResult> GetDesign(int id, CancellationToken cancellationToken)
    {
        if (!await CanManagePosterDesignsAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to view posters." });
        }

        var design = await _context.Set<AiPosterDesign>()
            .AsNoTracking()
            .FirstOrDefaultAsync(d => d.Id == id, cancellationToken);

        if (design == null)
        {
            return NotFound(new { message = "Design not found." });
        }

        PosterDesignJson? parsed;
        try
        {
            parsed = JsonSerializer.Deserialize<PosterDesignJson>(design.DesignJson, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });
        }
        catch
        {
            parsed = null;
        }

        if (parsed == null)
        {
            _logger.LogWarning("Design JSON parsing failed for design {DesignId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, new { message = "Stored design JSON is invalid." });
        }

        var response = new PosterDesignResponse
        {
            Id = design.Id,
            Prompt = design.Prompt,
            Template = design.Template,
            Style = design.Style,
            ImageUrl = design.ImageUrl,
            CreatedAt = design.CreatedAtUtc,
            Design = parsed
        };

        return Ok(new { message = "Design fetched successfully.", data = response });
    }

    [HttpGet("design/history")]
    public async Task<IActionResult> GetHistory(CancellationToken cancellationToken)
    {
        if (!await CanManagePosterDesignsAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to view poster history." });
        }

        var history = await _context.Set<AiPosterDesign>()
            .AsNoTracking()
            .OrderByDescending(d => d.CreatedAtUtc)
            .Take(40)
            .Select(d => new PosterHistoryItemResponse
            {
                Id = d.Id,
                Prompt = d.Prompt,
                Template = d.Template,
                Style = d.Style,
                ImageUrl = d.ImageUrl,
                CreatedAt = d.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        return Ok(new { message = "Poster history fetched successfully.", data = history });
    }

    [HttpPost("design/publish")]
    public async Task<IActionResult> PublishToSlot([FromBody] PublishPosterRequest request, CancellationToken cancellationToken)
    {
        if (!await CanManagePosterDesignsAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to publish posters." });
        }

        var slotCount = await GetConfiguredSlotCountAsync(cancellationToken);
        if (request.SlotIndex < 0 || request.SlotIndex >= slotCount)
        {
            return BadRequest(new { message = $"Invalid slot index. Must be between 0 and {slotCount - 1}." });
        }

        // 1. Unpublish any design currently in this slot
        var currentInSlot = await _context.Set<AiPosterDesign>()
            .FirstOrDefaultAsync(d => d.SlotIndex == request.SlotIndex, cancellationToken);
        
        if (currentInSlot != null)
        {
            currentInSlot.IsPublished = false;
            currentInSlot.SlotIndex = null;
            currentInSlot.ConnectPage = null;
        }

        // 2. Publish the new design
        var newDesign = await _context.Set<AiPosterDesign>()
            .FirstOrDefaultAsync(d => d.Id == request.DesignId, cancellationToken);

        if (newDesign == null)
        {
            return NotFound(new { message = "Design not found." });
        }

        newDesign.IsPublished = true;
        newDesign.SlotIndex = request.SlotIndex;
        newDesign.ConnectPage = request.ConnectPage;
        newDesign.UpdatedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);

        return Ok(new { message = $"Poster published to slot {request.SlotIndex + 1} successfully." });
    }

    [HttpDelete("design/unpublish/{slotIndex:int}")]
    public async Task<IActionResult> UnpublishSlot(int slotIndex, CancellationToken cancellationToken)
    {
        if (!await CanManagePosterDesignsAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to unpublish posters." });
        }

        var design = await _context.Set<AiPosterDesign>()
            .FirstOrDefaultAsync(d => d.SlotIndex == slotIndex, cancellationToken);

        if (design != null)
        {
            design.IsPublished = false;
            design.SlotIndex = null;
            design.ConnectPage = null;
            await _context.SaveChangesAsync(cancellationToken);
        }

        return Ok(new { message = "Slot cleared." });
    }

    [HttpGet("public/featured-posters")]
    [AllowAnonymous]
    public async Task<IActionResult> GetFeaturedPosters(CancellationToken cancellationToken)
    {
        var featured = await _context.Set<AiPosterDesign>()
            .AsNoTracking()
            .Where(d => d.IsPublished && d.SlotIndex != null)
            .OrderBy(d => d.SlotIndex)
            .Select(d => new 
            {
                d.Id,
                d.ImageUrl,
                d.Prompt,
                d.Template,
                d.SlotIndex,
                d.ConnectPage,
                d.DesignJson // If needed for HTML rendering on home page
            })
            .ToListAsync(cancellationToken);

        return Ok(new { data = featured });
    }

    public class PublishPosterRequest
    {
        public int DesignId { get; set; }
        public int SlotIndex { get; set; }
        public string? ConnectPage { get; set; }
    }

    [HttpGet("public/publish-settings")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublishSettings(CancellationToken cancellationToken)
    {
        var setting = await _context.Set<SystemSettings>()
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.SettingKey == "Media_Poster_Publish_Config", cancellationToken);

        if (setting == null)
        {
            return Ok(new 
            { 
                data = new 
                { 
                    animation = "scroll", 
                    speed = 5, 
                    slotCount = 3 
                } 
            });
        }

        return Ok(new { data = JsonSerializer.Deserialize<object>(setting.SettingValue) });
    }

    [HttpPost("design/publish-settings")]
    public async Task<IActionResult> SavePublishSettings([FromBody] object settings, CancellationToken cancellationToken)
    {
        if (!await CanManagePosterDesignsAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to change settings." });
        }

        var setting = await _context.Set<SystemSettings>()
            .FirstOrDefaultAsync(s => s.SettingKey == "Media_Poster_Publish_Config", cancellationToken);

        var jsonValue = JsonSerializer.Serialize(settings);

        if (setting == null)
        {
            setting = new SystemSettings
            {
                SettingKey = "Media_Poster_Publish_Config",
                SettingValue = jsonValue,
                Category = "MediaClub",
                Description = "Configuration for featured posters on the home page."
            };
            _context.Set<SystemSettings>().Add(setting);
        }
        else
        {
            setting.SettingValue = jsonValue;
            setting.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync(cancellationToken);

        return Ok(new { message = "Publish settings updated successfully." });
    }

    [HttpDelete("design/{id:int}")]
    public async Task<IActionResult> DeleteDesign(int id, CancellationToken cancellationToken)
    {
        if (!await CanManagePosterDesignsAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to delete posters." });
        }

        var design = await _context.Set<AiPosterDesign>()
            .FirstOrDefaultAsync(d => d.Id == id, cancellationToken);

        if (design == null)
        {
            return NotFound(new { message = "Design not found." });
        }

        await TryDeleteCloudinaryImageByUrlAsync(design.ImageUrl, cancellationToken);

        _context.Set<AiPosterDesign>().Remove(design);
        await _context.SaveChangesAsync(cancellationToken);

        return Ok(new { message = "Design deleted successfully." });
    }

    private int? GetActorId()
    {
        var claimValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                         ?? User.FindFirst("sub")?.Value
                         ?? User.FindFirst("id")?.Value;

        if (int.TryParse(claimValue, out var actorId))
        {
            return actorId;
        }

        return null;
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

    private async Task<bool> CanManagePosterDesignsAsync(CancellationToken cancellationToken)
    {
        var actorId = GetActorId();
        if (actorId is null or <= 0)
        {
            return false;
        }

        if (IsAdminActor())
        {
            return true;
        }

        if (!string.Equals(GetActorType(), "User", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        return await _context.ClubMemberships.AsNoTracking().AnyAsync(m =>
            m.UserId == actorId
            && m.ClubType == Clubs.MediaClub
            && m.IsActive, cancellationToken);
    }

    private async Task TryDeleteCloudinaryImageByUrlAsync(string? imageUrl, CancellationToken cancellationToken)
    {
        var publicId = ExtractCloudinaryPosterPublicId(imageUrl);
        if (string.IsNullOrWhiteSpace(publicId))
        {
            return;
        }

        try
        {
            await _cloudinaryMediaService.DeleteImageAsync(publicId, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to delete Cloudinary image for URL {ImageUrl}", imageUrl);
        }
    }

    private async Task<int> GetConfiguredSlotCountAsync(CancellationToken cancellationToken)
    {
        const int defaultSlotCount = 3;

        var setting = await _context.Set<SystemSettings>()
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.SettingKey == "Media_Poster_Publish_Config", cancellationToken);

        if (setting == null || string.IsNullOrWhiteSpace(setting.SettingValue))
        {
            return defaultSlotCount;
        }

        try
        {
            using var doc = JsonDocument.Parse(setting.SettingValue);
            if (doc.RootElement.ValueKind == JsonValueKind.Object
                && doc.RootElement.TryGetProperty("slotCount", out var slotCountEl)
                && slotCountEl.TryGetInt32(out var slotCount)
                && slotCount >= 1)
            {
                return slotCount;
            }
        }
        catch
        {
            // Fall back to default when settings JSON is malformed.
        }

        return defaultSlotCount;
    }

    private static string? ExtractCloudinaryPosterPublicId(string? imageUrl)
    {
        if (string.IsNullOrWhiteSpace(imageUrl))
        {
            return null;
        }

        var match = Regex.Match(
            imageUrl,
            @"(?<publicId>universe/posters/[^.?]+)(?:\.[a-zA-Z0-9]+)?(?:\?|$)",
            RegexOptions.IgnoreCase);

        if (!match.Success)
        {
            return null;
        }

        return Uri.UnescapeDataString(match.Groups["publicId"].Value);
    }
}
