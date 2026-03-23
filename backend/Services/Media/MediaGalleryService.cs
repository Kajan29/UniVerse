using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Media;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.Media;

public class MediaGalleryService : IMediaGalleryService
{
    private static readonly string[] AllowedCategories = ["Events", "Sports", "General", "Media Club", "Academic", "AI Generated"];

    private readonly AppDbContext _context;
    private readonly ICloudinaryMediaService _cloudinaryMediaService;

    public MediaGalleryService(AppDbContext context, ICloudinaryMediaService cloudinaryMediaService)
    {
        _context = context;
        _cloudinaryMediaService = cloudinaryMediaService;
    }

    public async Task<IReadOnlyList<GalleryImageDto>> GetGalleryImagesAsync(bool includeUnapproved, string? category, string? search, CancellationToken cancellationToken = default)
    {
        var query = _context.Set<MediaGalleryImage>()
            .AsNoTracking()
            .AsQueryable();

        if (!includeUnapproved)
        {
            query = query.Where(x => x.IsApproved);
        }

        if (!string.IsNullOrWhiteSpace(category) && !string.Equals(category, "All", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(x => x.Category == category);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var normalizedSearch = search.Trim().ToLower();
            query = query.Where(x =>
                x.Title.ToLower().Contains(normalizedSearch) ||
                x.TagsJson.ToLower().Contains(normalizedSearch));
        }

        var images = await query
            .OrderByDescending(x => x.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        return images.Select(MapToDto).ToList();
    }

    public async Task<GalleryImageDto> UploadGalleryImageAsync(UploadGalleryImageDto dto, int actorId, string actorType, CancellationToken cancellationToken = default)
    {
        ValidateUpload(dto);

        var uploadResult = await _cloudinaryMediaService.UploadImageAsync(dto.File!, cancellationToken);

        var tags = ParseTags(dto.Tags);
        var uploaderName = await ResolveUploaderNameAsync(actorId, actorType, cancellationToken);

        var image = new MediaGalleryImage
        {
            Title = dto.Title.Trim(),
            Category = dto.Category.Trim(),
            ImageUrl = uploadResult.SecureUrl,
            CloudinaryPublicId = uploadResult.PublicId,
            TagsJson = JsonSerializer.Serialize(tags),
            IsApproved = true,
            FileSizeBytes = uploadResult.Bytes,
            Width = uploadResult.Width,
            Height = uploadResult.Height,
            Format = uploadResult.Format,
            UploadedByName = uploaderName,
            UploadedByUserId = string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase) ? actorId : null,
            UploadedByAdminId = string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase) ? actorId : null,
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow
        };

        _context.Set<MediaGalleryImage>().Add(image);
        await _context.SaveChangesAsync(cancellationToken);

        return MapToDto(image);
    }

    public async Task<bool> DeleteGalleryImageAsync(int imageId, CancellationToken cancellationToken = default)
    {
        var image = await _context.Set<MediaGalleryImage>().FirstOrDefaultAsync(x => x.Id == imageId, cancellationToken);
        if (image == null)
        {
            return false;
        }

        await _cloudinaryMediaService.DeleteImageAsync(image.CloudinaryPublicId, cancellationToken);

        _context.Set<MediaGalleryImage>().Remove(image);
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static GalleryImageDto MapToDto(MediaGalleryImage image)
    {
        var tags = ParseTagsFromJson(image.TagsJson);

        return new GalleryImageDto
        {
            Id = image.Id,
            Title = image.Title,
            ImageURL = image.ImageUrl,
            Category = image.Category,
            Tags = tags,
            UploadedBy = image.UploadedByUserId ?? image.UploadedByAdminId ?? 0,
            UploaderName = image.UploadedByName,
            Date = image.CreatedAtUtc.ToString("O"),
            IsApproved = image.IsApproved,
            FileSize = image.FileSizeBytes,
            Dimensions = new ImageDimensionsDto
            {
                Width = image.Width,
                Height = image.Height
            }
        };
    }

    private static void ValidateUpload(UploadGalleryImageDto dto)
    {
        if (dto.File == null || dto.File.Length == 0)
        {
            throw new InvalidOperationException("Please upload a valid image file.");
        }

        if (dto.File.Length > 10 * 1024 * 1024)
        {
            throw new InvalidOperationException("Image size must be less than or equal to 10MB.");
        }

        var extension = Path.GetExtension(dto.File.FileName).ToLowerInvariant();
        var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".webp" };
        if (!allowedExtensions.Contains(extension))
        {
            throw new InvalidOperationException("Only JPG, PNG and WEBP images are allowed.");
        }

        if (string.IsNullOrWhiteSpace(dto.Title))
        {
            throw new InvalidOperationException("Image title is required.");
        }

        if (string.IsNullOrWhiteSpace(dto.Category))
        {
            throw new InvalidOperationException("Image category is required.");
        }

        if (!AllowedCategories.Contains(dto.Category.Trim(), StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Invalid image category.");
        }
    }

    private static string[] ParseTags(string? tags)
    {
        if (string.IsNullOrWhiteSpace(tags)) return [];

        return tags
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(t => t.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(20)
            .ToArray();
    }

    private static string[] ParseTagsFromJson(string tagsJson)
    {
        try
        {
            return JsonSerializer.Deserialize<string[]>(tagsJson) ?? [];
        }
        catch
        {
            return [];
        }
    }

    private async Task<string> ResolveUploaderNameAsync(int actorId, string actorType, CancellationToken cancellationToken)
    {
        if (string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            var admin = await _context.Admins.AsNoTracking().FirstOrDefaultAsync(x => x.Id == actorId, cancellationToken);
            if (admin != null)
            {
                return $"{admin.FirstName} {admin.LastName}".Trim();
            }
        }
        else
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == actorId, cancellationToken);
            if (user != null)
            {
                return $"{user.FirstName} {user.LastName}".Trim();
            }
        }

        return "Unknown";
    }
}
