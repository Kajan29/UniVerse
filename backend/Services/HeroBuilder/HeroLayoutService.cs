using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.HeroBuilder;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.HeroBuilder;

/// <summary>
/// Service implementation for Hero Layout operations.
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

    public async Task<HeroLayoutResponse> CreateLayoutAsync(SaveHeroLayoutRequest request, int actorId, string actorType)
    {
        var layout = new HeroLayout
        {
            Name = request.Name,
            LayoutJson = request.LayoutJson,
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow,
            Version = 1
        };

        ApplyActor(layout, actorId, actorType, isCreate: true);

        _context.HeroLayouts.Add(layout);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout created: {LayoutId} by {ActorType} {ActorId}", layout.Id, actorType, actorId);

        return await GetLayoutByIdAsync(layout.Id)
            ?? throw new InvalidOperationException("Failed to retrieve created layout");
    }

    public async Task<HeroLayoutResponse> UpdateLayoutAsync(int id, SaveHeroLayoutRequest request, int actorId, string actorType)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null)
        {
            throw new KeyNotFoundException($"Layout with ID {id} not found");
        }

        layout.Name = request.Name;
        layout.LayoutJson = request.LayoutJson;
        layout.UpdatedAtUtc = DateTime.UtcNow;
        layout.Version++;

        if (layout.ApprovalStatus == HeroApprovalStatuses.Rejected)
        {
            layout.ApprovalStatus = HeroApprovalStatuses.Draft;
            layout.ReviewNotes = null;
            layout.ReviewedAtUtc = null;
            layout.ReviewedByAdminId = null;
        }

        if (layout.ApprovalStatus == HeroApprovalStatuses.PendingApproval)
        {
            layout.ApprovalStatus = HeroApprovalStatuses.Draft;
            layout.SubmittedAtUtc = null;
        }

        ApplyActor(layout, actorId, actorType, isCreate: false);

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout updated: {LayoutId} by {ActorType} {ActorId}", layout.Id, actorType, actorId);

        return await GetLayoutByIdAsync(layout.Id)
            ?? throw new InvalidOperationException("Failed to retrieve updated layout");
    }

    public async Task<HeroLayoutResponse?> GetLayoutByIdAsync(int id)
    {
        var layout = await QueryLayouts()
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        return layout == null ? null : MapToResponse(layout);
    }

    public async Task<HeroLayoutListResponse> GetAllLayoutsAsync(HeroLayoutQueryParams queryParams)
    {
        var query = QueryLayouts()
            .Where(l => !l.IsDeleted);

        if (!string.IsNullOrWhiteSpace(queryParams.Search))
        {
            var searchLower = queryParams.Search.ToLower();
            query = query.Where(l => l.Name.ToLower().Contains(searchLower));
        }

        if (queryParams.IsPublished.HasValue)
        {
            query = query.Where(l => l.IsPublished == queryParams.IsPublished.Value);
        }

        var total = await query.CountAsync();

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

    public async Task<bool> DeleteLayoutAsync(int id)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null)
        {
            return false;
        }

        layout.IsDeleted = true;
        layout.IsPublished = false;
        layout.UpdatedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout soft deleted: {LayoutId}", id);
        return true;
    }

    public async Task<bool> HardDeleteLayoutAsync(int id)
    {
        var layout = await _context.HeroLayouts.FindAsync(id);
        if (layout == null)
        {
            return false;
        }

        _context.HeroLayouts.Remove(layout);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout hard deleted: {LayoutId}", id);
        return true;
    }

    public async Task<HeroLayoutResponse?> DuplicateLayoutAsync(int id, DuplicateLayoutRequest? request, int actorId, string actorType)
    {
        var original = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (original == null)
        {
            return null;
        }

        var duplicate = new HeroLayout
        {
            Name = string.IsNullOrWhiteSpace(request?.Name) ? $"Copy of {original.Name}" : request!.Name!,
            LayoutJson = original.LayoutJson,
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow,
            IsPublished = false,
            ApprovalStatus = HeroApprovalStatuses.Draft,
            ThumbnailUrl = original.ThumbnailUrl,
            Version = 1
        };

        ApplyActor(duplicate, actorId, actorType, isCreate: true);

        _context.HeroLayouts.Add(duplicate);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout duplicated: {OriginalId} -> {NewId} by {ActorType} {ActorId}",
            id, duplicate.Id, actorType, actorId);

        return await GetLayoutByIdAsync(duplicate.Id);
    }

    public async Task<HeroLayoutResponse?> SubmitLayoutForApprovalAsync(int id, int actorId)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null)
        {
            return null;
        }

        layout.ApprovalStatus = HeroApprovalStatuses.PendingApproval;
        layout.SubmittedAtUtc = DateTime.UtcNow;
        layout.IsPublished = false;
        layout.UpdatedAtUtc = DateTime.UtcNow;
        layout.UpdatedByUserId = actorId;
        layout.UpdatedByAdminId = null;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout submitted for approval: {LayoutId} by user {ActorId}", id, actorId);
        return await GetLayoutByIdAsync(id);
    }

    public async Task<HeroLayoutResponse?> ApproveLayoutAsync(int id, ReviewHeroLayoutRequest request, int adminId)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null)
        {
            return null;
        }

        layout.ApprovalStatus = HeroApprovalStatuses.Approved;
        layout.ReviewNotes = string.IsNullOrWhiteSpace(request.ReviewNotes) ? null : request.ReviewNotes.Trim();
        layout.ReviewedAtUtc = DateTime.UtcNow;
        layout.ReviewedByAdminId = adminId;
        layout.UpdatedAtUtc = DateTime.UtcNow;
        layout.UpdatedByAdminId = adminId;
        layout.UpdatedByUserId = null;

        await _context.SaveChangesAsync();

        if (request.PublishImmediately)
        {
            await PublishLayoutAsync(id);
        }

        _logger.LogInformation("Hero layout approved: {LayoutId} by admin {AdminId}", id, adminId);
        return await GetLayoutByIdAsync(id);
    }

    public async Task<HeroLayoutResponse?> RejectLayoutAsync(int id, ReviewHeroLayoutRequest request, int adminId)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null)
        {
            return null;
        }

        layout.ApprovalStatus = HeroApprovalStatuses.Rejected;
        layout.IsPublished = false;
        layout.ReviewNotes = string.IsNullOrWhiteSpace(request.ReviewNotes) ? null : request.ReviewNotes.Trim();
        layout.ReviewedAtUtc = DateTime.UtcNow;
        layout.ReviewedByAdminId = adminId;
        layout.UpdatedAtUtc = DateTime.UtcNow;
        layout.UpdatedByAdminId = adminId;
        layout.UpdatedByUserId = null;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout rejected: {LayoutId} by admin {AdminId}", id, adminId);
        return await GetLayoutByIdAsync(id);
    }

    public async Task<bool> PublishLayoutAsync(int id)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null)
        {
            return false;
        }

        if (!string.Equals(layout.ApprovalStatus, HeroApprovalStatuses.Approved, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Only approved hero layouts can be published.");
        }

        var publishedLayouts = await _context.HeroLayouts
            .Where(l => l.IsPublished && l.Id != id)
            .ToListAsync();

        foreach (var publishedLayout in publishedLayouts)
        {
            publishedLayout.IsPublished = false;
            publishedLayout.UpdatedAtUtc = DateTime.UtcNow;
        }

        layout.IsPublished = true;
        layout.ApprovalStatus = HeroApprovalStatuses.Approved;
        layout.UpdatedAtUtc = DateTime.UtcNow;

        var useDefaultHeroSetting = await _context.SystemSettings
            .FirstOrDefaultAsync(s => s.SettingKey == "useDefaultHeroImage");

        if (useDefaultHeroSetting == null)
        {
            _context.SystemSettings.Add(new SystemSettings
            {
                SettingKey = "useDefaultHeroImage",
                SettingValue = "false",
                Category = "system",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }
        else if (!string.Equals(useDefaultHeroSetting.SettingValue, "false", StringComparison.OrdinalIgnoreCase))
        {
            useDefaultHeroSetting.SettingValue = "false";
            useDefaultHeroSetting.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        await EnforceSinglePublishedLayoutAsync(layout.Id);

        _logger.LogInformation("Hero layout published: {LayoutId}", id);
        return true;
    }

    public async Task<bool> UnpublishLayoutAsync(int id)
    {
        var layout = await _context.HeroLayouts
            .FirstOrDefaultAsync(l => l.Id == id && !l.IsDeleted);

        if (layout == null)
        {
            return false;
        }

        layout.IsPublished = false;
        layout.UpdatedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Hero layout unpublished: {LayoutId}", id);
        return true;
    }

    public async Task<HeroLayoutResponse?> GetActiveLayoutAsync()
    {
        var layout = await QueryLayouts()
            .FirstOrDefaultAsync(l => l.IsPublished && !l.IsDeleted && l.ApprovalStatus == HeroApprovalStatuses.Approved);

        return layout == null ? null : MapToResponse(layout);
    }

    public async Task<HeroNotificationListResponse> GetNotificationsAsync(int actorId, string actorType)
    {
        if (actorId <= 0)
        {
            return new HeroNotificationListResponse();
        }

        var notifications = new List<HeroNotificationItemDto>();

        if (string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            var pendingLayouts = await QueryLayouts()
                .Where(l => !l.IsDeleted && l.ApprovalStatus == HeroApprovalStatuses.PendingApproval)
                .OrderByDescending(l => l.SubmittedAtUtc ?? l.UpdatedAtUtc)
                .Take(8)
                .ToListAsync();

            notifications.AddRange(pendingLayouts.Select(layout => new HeroNotificationItemDto
            {
                Id = $"hero-pending-{layout.Id}",
                Type = "hero-pending-approval",
                Title = "Hero image approval needed",
                Message = $"\"{layout.Name}\" is waiting for admin review.",
                TargetUrl = "/admin/hero-approvals",
                CreatedAtUtc = layout.SubmittedAtUtc ?? layout.UpdatedAtUtc
            }));
        }
        else
        {
            var relevantLayouts = await QueryLayouts()
                .Where(l => !l.IsDeleted && (
                    l.CreatedByUserId == actorId
                    || (l.ApprovalStatus == HeroApprovalStatuses.Approved && l.IsPublished)))
                .OrderByDescending(l => l.ReviewedAtUtc ?? l.SubmittedAtUtc ?? l.UpdatedAtUtc)
                .Take(12)
                .ToListAsync();

            notifications.AddRange(relevantLayouts
                .Select(layout => BuildUserNotification(layout, actorId))
                .Where(item => item != null)!
                .Cast<HeroNotificationItemDto>());
        }

        return new HeroNotificationListResponse
        {
            Notifications = notifications
                .OrderByDescending(item => item.CreatedAtUtc)
                .Take(12)
                .ToList()
        };
    }

    private IQueryable<HeroLayout> QueryLayouts()
    {
        return _context.HeroLayouts
            .Include(l => l.CreatedByAdmin)
            .Include(l => l.CreatedByUser)
            .Include(l => l.ReviewedByAdmin);
    }

    private static HeroNotificationItemDto? BuildUserNotification(HeroLayout layout, int actorId)
    {
        var createdAt = layout.ReviewedAtUtc ?? layout.SubmittedAtUtc ?? layout.UpdatedAtUtc;
        var targetUrl = layout.Id > 0 ? $"/media/hero?id={layout.Id}" : "/media/hero";

        if (layout.CreatedByUserId == actorId)
        {
            if (layout.ApprovalStatus == HeroApprovalStatuses.PendingApproval && layout.SubmittedAtUtc.HasValue)
            {
                return new HeroNotificationItemDto
                {
                    Id = $"hero-submitted-{layout.Id}",
                    Type = "hero-submitted",
                    Title = "Hero image submitted",
                    Message = $"\"{layout.Name}\" was sent to admins for approval.",
                    TargetUrl = targetUrl,
                    CreatedAtUtc = createdAt
                };
            }

            if (layout.ApprovalStatus == HeroApprovalStatuses.Rejected && layout.ReviewedAtUtc.HasValue)
            {
                return new HeroNotificationItemDto
                {
                    Id = $"hero-rejected-{layout.Id}",
                    Type = "hero-rejected",
                    Title = "Hero image needs changes",
                    Message = $"\"{layout.Name}\" was rejected by an admin.",
                    TargetUrl = targetUrl,
                    CreatedAtUtc = createdAt
                };
            }

            if (layout.ApprovalStatus == HeroApprovalStatuses.Approved && layout.ReviewedAtUtc.HasValue)
            {
                return new HeroNotificationItemDto
                {
                    Id = $"hero-approved-{layout.Id}",
                    Type = "hero-approved",
                    Title = layout.IsPublished ? "Hero image is live" : "Hero image approved",
                    Message = layout.IsPublished
                        ? $"\"{layout.Name}\" is now published on the main page."
                        : $"\"{layout.Name}\" was approved by an admin.",
                    TargetUrl = targetUrl,
                    CreatedAtUtc = createdAt
                };
            }
        }

        if (layout.ApprovalStatus == HeroApprovalStatuses.Approved && layout.IsPublished)
        {
            return new HeroNotificationItemDto
            {
                Id = $"hero-live-{layout.Id}",
                Type = "hero-live",
                Title = "New homepage hero published",
                Message = $"\"{layout.Name}\" is now live on the main page.",
                TargetUrl = "/",
                CreatedAtUtc = createdAt
            };
        }

        return null;
    }

    private static void ApplyActor(HeroLayout layout, int actorId, string actorType, bool isCreate)
    {
        if (string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            if (isCreate)
            {
                layout.CreatedByAdminId = actorId;
                layout.CreatedByUserId = null;
            }

            layout.UpdatedByAdminId = actorId;
            layout.UpdatedByUserId = null;
            return;
        }

        if (isCreate)
        {
            layout.CreatedByUserId = actorId;
            layout.CreatedByAdminId = null;
        }

        layout.UpdatedByUserId = actorId;
        layout.UpdatedByAdminId = null;
    }

    private async Task EnforceSinglePublishedLayoutAsync(int preferredLayoutId)
    {
        var publishedLayouts = await _context.HeroLayouts
            .Where(l => l.IsPublished && !l.IsDeleted)
            .OrderByDescending(l => l.UpdatedAtUtc)
            .ToListAsync();

        if (publishedLayouts.Count <= 1)
        {
            return;
        }

        var keepLayout = publishedLayouts.FirstOrDefault(l => l.Id == preferredLayoutId) ?? publishedLayouts[0];

        foreach (var publishedLayout in publishedLayouts)
        {
            if (publishedLayout.Id == keepLayout.Id)
            {
                continue;
            }

            publishedLayout.IsPublished = false;
            publishedLayout.UpdatedAtUtc = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();

        _logger.LogWarning(
            "Detected multiple published hero layouts. Enforced single published layout {LayoutId} and unpublished {Count} layouts.",
            keepLayout.Id,
            publishedLayouts.Count - 1);
    }

    private static HeroLayoutResponse MapToResponse(HeroLayout layout)
    {
        return new HeroLayoutResponse
        {
            Id = layout.Id,
            Name = layout.Name,
            LayoutJson = layout.LayoutJson,
            IsPublished = layout.IsPublished,
            ApprovalStatus = layout.ApprovalStatus,
            CreatedAt = layout.CreatedAtUtc,
            UpdatedAt = layout.UpdatedAtUtc,
            SubmittedAt = layout.SubmittedAtUtc,
            ReviewedAt = layout.ReviewedAtUtc,
            CreatedByAdminId = layout.CreatedByAdminId,
            CreatedByAdminName = layout.CreatedByAdmin != null
                ? $"{layout.CreatedByAdmin.FirstName} {layout.CreatedByAdmin.LastName}".Trim()
                : null,
            CreatedByUserId = layout.CreatedByUserId,
            CreatedByUserName = layout.CreatedByUser != null
                ? $"{layout.CreatedByUser.FirstName} {layout.CreatedByUser.LastName}".Trim()
                : null,
            ReviewedByAdminId = layout.ReviewedByAdminId,
            ReviewedByAdminName = layout.ReviewedByAdmin != null
                ? $"{layout.ReviewedByAdmin.FirstName} {layout.ReviewedByAdmin.LastName}".Trim()
                : null,
            ReviewNotes = layout.ReviewNotes,
            ThumbnailUrl = layout.ThumbnailUrl,
            Version = layout.Version
        };
    }
}
