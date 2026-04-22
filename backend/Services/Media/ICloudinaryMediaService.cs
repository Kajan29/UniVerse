using Microsoft.AspNetCore.Http;

namespace UniVerse.Api.Services.Media;

public interface ICloudinaryMediaService
{
    Task<CloudinaryUploadResult> UploadImageAsync(IFormFile file, CancellationToken cancellationToken = default);
    Task<CloudinaryUploadResult> UploadBase64ImageAsync(string imageBase64, CancellationToken cancellationToken = default);
    Task<CloudinaryUploadResult> UploadProfileImageAsync(IFormFile file, int userId, CancellationToken cancellationToken = default);
    Task<CloudinaryUploadResult> UploadEventImageAsync(IFormFile file, int eventId, CancellationToken cancellationToken = default);
    Task<CloudinaryUploadResult> UploadSupportTicketImageAsync(IFormFile file, CancellationToken cancellationToken = default);
    Task DeleteImageAsync(string publicId, CancellationToken cancellationToken = default);
}

public sealed class CloudinaryUploadResult
{
    public string SecureUrl { get; set; } = string.Empty;
    public string PublicId { get; set; } = string.Empty;
    public string? ThumbnailUrl { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public long Bytes { get; set; }
    public string? Format { get; set; }
}
