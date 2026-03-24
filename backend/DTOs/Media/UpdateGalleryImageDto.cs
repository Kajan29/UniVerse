using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace UniVerse.Api.DTOs.Media;

public class UpdateGalleryImageDto
{
    /// <summary>
    /// Optional: new image file to replace the existing one.
    /// If provided, the old image will be deleted from Cloudinary.
    /// </summary>
    public IFormFile? File { get; set; }

    [Required]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string Category { get; set; } = "General";

    [MaxLength(500)]
    public string? Tags { get; set; }
}
