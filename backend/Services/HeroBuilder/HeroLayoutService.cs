using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.HeroBuilder;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.HeroBuilder;

/// <summary>
/// Service implementation for Hero Layout operations
/// </summary>
public class HeroLayoutService : IHeroLayoutService
{
    private readonly AppDbContext _context;
    private readonly ILogger<HeroLayoutService> _logger;

    public HeroLayoutService(AppDbContext context, ILogger<HeroLayoutService> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<HeroLayoutResponse> CreateLayoutAsync(SaveHeroLayoutRequest request, int? adminId)
    {
        var layout = new HeroLayout
        {
            Name = request.Name,
            LayoutJson = request.LayoutJson,
            CreatedByAdminId = adminId,
            UpdatedByAdminId = adminId,
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow,
            Version = 1
        };

        _context.HeroLayouts.Add(layout);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout created: {LayoutId} by actor adminId {AdminId}", layout.Id, adminId);

        return await GetLayoutByIdAsync(layout.Id) ?? throw new InvalidOperationException("Failed to retrieve created layout");
    }

    /// <inheritdoc />
    public async Task<HeroLayoutResponse> UpdateLayoutAsync(int id, SaveHeroLayoutRequest request, int? adminId)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null)
        {
            throw new KeyNotFoundException($"Layout with ID {id} not found");
        }

        layout.Name = request.Name;
        layout.LayoutJson = request.LayoutJson;
        layout.UpdatedByAdminId = adminId;
        layout.UpdatedAtUtc = DateTime.UtcNow;
        layout.Version++;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout updated: {LayoutId} by actor adminId {AdminId}", layout.Id, adminId);

        return await GetLayoutByIdAsync(layout.Id) ?? throw new InvalidOperationException("Failed to retrieve updated layout");
    }

    /// <inheritdoc />
    public async Task<HeroLayoutResponse?> GetLayoutByIdAsync(int id)
    {
        var layout = await _context.HeroLayouts
            .Include(l => l.CreatedByAdmin)
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null) return null;

        return MapToResponse(layout);
    }

    /// <inheritdoc />
    public async Task<HeroLayoutListResponse> GetAllLayoutsAsync(HeroLayoutQueryParams queryParams)
    {
        var query = _context.HeroLayouts
            .Include(l => l.CreatedByAdmin)
            .Where(l => !l.IsDeleted);

        // Apply search filter
        if (!string.IsNullOrWhiteSpace(queryParams.Search))
        {
            var searchLower = queryParams.Search.ToLower();
            query = query.Where(l => l.Name.ToLower().Contains(searchLower));
        }

        // Apply published filter
        if (queryParams.IsPublished.HasValue)
        {
            query = query.Where(l => l.IsPublished == queryParams.IsPublished.Value);
        }

        // Get total count
        var total = await query.CountAsync();

        // Apply sorting
        query = queryParams.SortBy.ToLower() switch
        {
            "name" => queryParams.SortDescending
                ? query.OrderByDescending(l => l.Name)
                : query.OrderBy(l => l.Name),
            "createdat" => queryParams.SortDescending
                ? query.OrderByDescending(l => l.CreatedAtUtc)
                : query.OrderBy(l => l.CreatedAtUtc),
            _ => queryParams.SortDescending
                ? query.OrderByDescending(l => l.UpdatedAtUtc)
                : query.OrderBy(l => l.UpdatedAtUtc)
        };

        // Apply pagination
        var layouts = await query
            .Skip((queryParams.Page - 1) * queryParams.PageSize)
            .Take(queryParams.PageSize)
            .ToListAsync();

        return new HeroLayoutListResponse
        {
            Layouts = layouts.Select(MapToResponse).ToList(),
            Total = total,
            Page = queryParams.Page,
            PageSize = queryParams.PageSize
        };
    }

    /// <inheritdoc />
    public async Task<bool> DeleteLayoutAsync(int id)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null) return false;

        layout.IsDeleted = true;
        layout.IsPublished = false; // Unpublish when deleted
        layout.UpdatedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout soft deleted: {LayoutId}", id);
        return true;
    }

    /// <inheritdoc />
    public async Task<bool> HardDeleteLayoutAsync(int id)
    {
        var layout = await _context.HeroLayouts.FindAsync(id);
        if (layout == null) return false;

        _context.HeroLayouts.Remove(layout);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout hard deleted: {LayoutId}", id);
        return true;
    }

    /// <inheritdoc />
    public async Task<HeroLayoutResponse?> DuplicateLayoutAsync(int id, DuplicateLayoutRequest? request, int? adminId)
    {
        var original = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (original == null) return null;

        var newName = !string.IsNullOrWhiteSpace(request?.Name)
            ? request.Name
            : $"Copy of {original.Name}";

        var duplicate = new HeroLayout
        {
            Name = newName,
            LayoutJson = original.LayoutJson,
            CreatedByAdminId = adminId,
            UpdatedByAdminId = adminId,
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow,
            IsPublished = false, // New copies are unpublished
            ThumbnailUrl = original.ThumbnailUrl,
            Version = 1
        };

        _context.HeroLayouts.Add(duplicate);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout duplicated: {OriginalId} -> {NewId} by actor adminId {AdminId}",
            id, duplicate.Id, adminId);

        return await GetLayoutByIdAsync(duplicate.Id);
    }

    /// <inheritdoc />
    public async Task<bool> PublishLayoutAsync(int id)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null) return false;

        // Unpublish all other layouts first (only one can be active)
        var publishedLayouts = await _context.HeroLayouts
            .Where(l => l.IsPublished && l.Id != id)
            .ToListAsync();

        foreach (var pl in publishedLayouts)
        {
            pl.IsPublished = false;
            pl.UpdatedAtUtc = DateTime.UtcNow;
        }

        layout.IsPublished = true;
        layout.UpdatedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout published: {LayoutId}", id);
        return true;
    }

    /// <inheritdoc />
    public async Task<bool> UnpublishLayoutAsync(int id)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null) return false;

        layout.IsPublished = false;
        layout.UpdatedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout unpublished: {LayoutId}", id);
        return true;
    }

    /// <inheritdoc />
    public async Task<HeroLayoutResponse?> GetActiveLayoutAsync()
    {
        var layout = await _context.HeroLayouts
            .Include(l => l.CreatedByAdmin)
            .FirstOrDefaultAsync(l => l.IsPublished && !l.IsDeleted);

        return layout != null ? MapToResponse(layout) : null;
    }

    /// <summary>
    /// Map entity to response DTO
    /// </summary>
    private static HeroLayoutResponse MapToResponse(HeroLayout layout)
    {
        return new HeroLayoutResponse
        {
            Id = layout.Id,
            Name = layout.Name,
            LayoutJson = layout.LayoutJson,
            IsPublished = layout.IsPublished,
            CreatedAt = layout.CreatedAtUtc,
            UpdatedAt = layout.UpdatedAtUtc,
            CreatedByAdminId = layout.CreatedByAdminId,
            CreatedByAdminName = layout.CreatedByAdmin != null
                ? $"{layout.CreatedByAdmin.FirstName} {layout.CreatedByAdmin.LastName}"
                : null,
            ThumbnailUrl = layout.ThumbnailUrl,
            Version = layout.Version
        };
    }
}
