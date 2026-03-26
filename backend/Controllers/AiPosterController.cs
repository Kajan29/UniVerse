using System.Security.Claims;
using System.Text.Json;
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
    private readonly ILogger<AiPosterController> _logger;

    public AiPosterController(
        AppDbContext context,
        IAiPosterGenerationService posterGenerationService,
        ILogger<AiPosterController> logger)
    {
        _context = context;
        _posterGenerationService = posterGenerationService;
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

        var design = new AiPosterDesign
        {
            DesignJson = JsonSerializer.Serialize(request.Design),
            Prompt = request.Prompt,
            Template = request.Template ?? request.Design.Template,
            Style = request.Style ?? request.Design.Style,
            ImageUrl = request.ImageUrl,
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
                createdAt = design.CreatedAtUtc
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
}
