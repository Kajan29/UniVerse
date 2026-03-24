using System.ComponentModel.DataAnnotations;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

/// <summary>
/// Hero Layout entity for storing customizable hero image configurations.
/// The layout JSON contains all canvas elements, positions, styles, and settings.
/// </summary>
public class HeroLayout
{
    public int Id { get; set; }

    /// <summary>
    /// Human-readable name for the layout
    /// </summary>
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// JSON string containing the complete layout configuration.
    /// Includes elements array, canvas dimensions, background settings, etc.
    /// </summary>
    [Required]
    public string LayoutJson { get; set; } = "{}";

    /// <summary>
    /// Whether this layout is currently published/active for display
    /// </summary>
    public bool IsPublished { get; set; } = false;

    /// <summary>
    /// Whether this layout is soft-deleted
    /// </summary>
    public bool IsDeleted { get; set; } = false;

    /// <summary>
    /// Timestamp when the layout was created
    /// </summary>
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Timestamp when the layout was last updated
    /// </summary>
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Admin who created this layout (nullable for system-generated)
    /// </summary>
    public int? CreatedByAdminId { get; set; }
    public Admin? CreatedByAdmin { get; set; }

    /// <summary>
    /// Admin who last updated this layout
    /// </summary>
    public int? UpdatedByAdminId { get; set; }
    public Admin? UpdatedByAdmin { get; set; }

    /// <summary>
    /// Optional thumbnail URL for preview in layout list
    /// </summary>
    [MaxLength(1000)]
    public string? ThumbnailUrl { get; set; }

    /// <summary>
    /// Version number for optimistic concurrency
    /// </summary>
    public int Version { get; set; } = 1;
}
