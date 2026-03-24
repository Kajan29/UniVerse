using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Options;

namespace UniVerse.Api.Services.Media;

public class CloudinaryMediaService : ICloudinaryMediaService
{
    private readonly Cloudinary _cloudinary;

    public CloudinaryMediaService(IOptions<CloudinarySettings> settings)
    {
        var cfg = settings.Value;
        if (string.IsNullOrWhiteSpace(cfg.CloudName) || string.IsNullOrWhiteSpace(cfg.ApiKey) || string.IsNullOrWhiteSpace(cfg.ApiSecret))
        {
            throw new InvalidOperationException("Cloudinary is not configured. Set Cloudinary:CloudName, Cloudinary:ApiKey and Cloudinary:ApiSecret.");
        }

        var account = new Account(cfg.CloudName, cfg.ApiKey, cfg.ApiSecret);
        _cloudinary = new Cloudinary(account);
    }

    public async Task<CloudinaryUploadResult> UploadImageAsync(IFormFile file, CancellationToken cancellationToken = default)
    {
        await using var stream = file.OpenReadStream();
        var uploadParams = new ImageUploadParams
        {
            File = new FileDescription(file.FileName, stream),
            Folder = "universe/gallery",
            UseFilename = true,
            UniqueFilename = true,
            Overwrite = false
        };

        var result = await _cloudinary.UploadAsync(uploadParams, cancellationToken);
        if (result.Error != null)
        {
            throw new InvalidOperationException(result.Error.Message);
        }

        return new CloudinaryUploadResult
        {
            SecureUrl = result.SecureUrl?.ToString() ?? string.Empty,
            PublicId = result.PublicId,
            Width = result.Width,
            Height = result.Height,
            Bytes = result.Bytes,
            Format = result.Format
        };
    }

    public async Task<CloudinaryUploadResult> UploadProfileImageAsync(IFormFile file, int userId, CancellationToken cancellationToken = default)
    {
        await using var stream = file.OpenReadStream();
        var uploadParams = new ImageUploadParams
        {
            File = new FileDescription(file.FileName, stream),
            Folder = "universe/profiles",
            PublicId = $"user_{userId}",
            Overwrite = true,
            Transformation = new Transformation()
                .Width(400).Height(400).Crop("fill").Gravity("face")
        };

        var result = await _cloudinary.UploadAsync(uploadParams, cancellationToken);
        if (result.Error != null)
        {
            throw new InvalidOperationException(result.Error.Message);
        }

        return new CloudinaryUploadResult
        {
            SecureUrl = result.SecureUrl?.ToString() ?? string.Empty,
            PublicId = result.PublicId,
            Width = result.Width,
            Height = result.Height,
            Bytes = result.Bytes,
            Format = result.Format
        };
    }

    public async Task<CloudinaryUploadResult> UploadEventImageAsync(IFormFile file, int eventId, CancellationToken cancellationToken = default)
    {
        await using var stream = file.OpenReadStream();
        var uploadParams = new ImageUploadParams
        {
            File = new FileDescription(file.FileName, stream),
            Folder = "universe/events",
            PublicId = $"event_{eventId}_{DateTime.UtcNow.Ticks}",
            Overwrite = true,
            Transformation = new Transformation()
                .Width(1200).Height(630).Crop("fill").Gravity("auto").Quality("auto")
        };

        var result = await _cloudinary.UploadAsync(uploadParams, cancellationToken);
        if (result.Error != null)
        {
            throw new InvalidOperationException(result.Error.Message);
        }

        // Generate thumbnail URL
        var thumbnailUrl = _cloudinary.Api.UrlImgUp
            .Transform(new Transformation().Width(400).Height(225).Crop("fill").Gravity("auto"))
            .BuildUrl(result.PublicId);

        return new CloudinaryUploadResult
        {
            SecureUrl = result.SecureUrl?.ToString() ?? string.Empty,
            PublicId = result.PublicId,
            ThumbnailUrl = thumbnailUrl,
            Width = result.Width,
            Height = result.Height,
            Bytes = result.Bytes,
            Format = result.Format
        };
    }

    public async Task DeleteImageAsync(string publicId, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(publicId)) return;

        var deletionParams = new DeletionParams(publicId)
        {
            ResourceType = ResourceType.Image
        };

        var result = await _cloudinary.DestroyAsync(deletionParams);
        if (result.Error != null)
        {
            throw new InvalidOperationException(result.Error.Message);
        }
    }
}
