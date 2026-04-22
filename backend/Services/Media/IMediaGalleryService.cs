using UniVerse.Api.DTOs.Media;

namespace UniVerse.Api.Services.Media;

public interface IMediaGalleryService
{
    Task<IReadOnlyList<GalleryImageDto>> GetGalleryImagesAsync(bool includeUnapproved, string? category, string? search, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<GalleryImageDto>> GetGalleryImagesByUserAsync(int userId, CancellationToken cancellationToken = default);
    Task<GalleryImageDto> UploadGalleryImageAsync(UploadGalleryImageDto dto, int actorId, string actorType, bool isApproved, CancellationToken cancellationToken = default);
    Task<GalleryImageDto?> UpdateGalleryImageAsync(int imageId, UpdateGalleryImageDto dto, CancellationToken cancellationToken = default);
    Task<GalleryImageDto?> UpdateGalleryImageApprovalAsync(int imageId, bool isApproved, CancellationToken cancellationToken = default);
    Task<bool> DeleteGalleryImageAsync(int imageId, CancellationToken cancellationToken = default);
}
