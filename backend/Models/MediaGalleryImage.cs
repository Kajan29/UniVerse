using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public class MediaGalleryImage
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public string CloudinaryPublicId { get; set; } = string.Empty;
    public string Category { get; set; } = "General";
    public string TagsJson { get; set; } = "[]";
    public bool IsApproved { get; set; } = true;
    public long FileSizeBytes { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public string? Format { get; set; }
    public int? UploadedByUserId { get; set; }
    public int? UploadedByAdminId { get; set; }
    public string UploadedByName { get; set; } = "Unknown";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public User? UploadedByUser { get; set; }
    public Admin? UploadedByAdmin { get; set; }
}
